import json
import os
import sys
import unittest
from decimal import Decimal
from pathlib import Path
from unittest.mock import MagicMock, patch

# Configurar entorno de pruebas aislado antes de importar lambda_function
os.environ.setdefault('AWS_EC2_METADATA_DISABLED', 'true')
os.environ.setdefault('AWS_ACCESS_KEY_ID', 'testing')
os.environ.setdefault('AWS_SECRET_ACCESS_KEY', 'testing')
os.environ.setdefault('AWS_DEFAULT_REGION', 'us-east-2')
os.environ.setdefault('AWS_REGION', 'us-east-2')

sys.modules.setdefault('boto3', MagicMock())
sys.path.insert(0, str(Path(__file__).resolve().parent))

import lambda_function as lf  # noqa: E402


def build_event(method='GET', body=None):
    raw_body = body
    if isinstance(body, dict):
        raw_body = json.dumps(body)
    return {
        'requestContext': {'http': {'method': method}},
        'body': raw_body,
    }


class TestLambdaHelpers(unittest.TestCase):
    def test_limpiar_texto_elimina_caracteres_control_y_recorta(self):
        sucio = '  Hola\x00\x07 Mundo Técnico  '
        self.assertEqual(lf.limpiar_texto(sucio, 50), 'Hola Mundo Técnico')
        self.assertEqual(lf.limpiar_texto('abcdef', 3), 'abc')
        self.assertEqual(lf.limpiar_texto(None, 20, 'Respaldo'), 'Respaldo')

    def test_validar_url_bloquea_esquemas_peligrosos_y_portadas_genericas(self):
        self.assertEqual(lf.validar_url('javascript:alert(1)'), '')
        self.assertEqual(lf.validar_url('data:text/html,<script>alert(1)</script>'), '')
        self.assertEqual(lf.validar_url('https://github.com/'), '')
        self.assertEqual(lf.validar_url('https://github.com/solo-usuario'), '')
        self.assertEqual(
            lf.validar_url('https://github.com/y-quinN1/CHERO-NIX'),
            'https://github.com/y-quinN1/CHERO-NIX',
        )
        self.assertEqual(
            lf.validar_url('https://chero-nix.amplify.app/'),
            'https://chero-nix.amplify.app/',
        )

    def test_decimal_encoder_convierte_enteros_y_flotantes(self):
        payload = {'entero': Decimal('85'), 'decimal': Decimal('85.5')}
        serializado = json.loads(json.dumps(payload, cls=lf.DecimalEncoder))
        self.assertEqual(serializado, {'entero': 85, 'decimal': 85.5})
        self.assertIsInstance(serializado['entero'], int)
        self.assertIsInstance(serializado['decimal'], float)

    def test_evaluar_respaldo_estricto_clasifica_segun_calidad(self):
        bajo = lf.evaluar_respaldo_estricto('App', 'hola mundo prueba corta', '', '')
        self.assertEqual(bajo['estado'], 'EN OBSERVACIÓN')
        self.assertEqual(bajo['insignia'], 'Falta Contexto')
        self.assertLessEqual(bajo['score'], 30)

        descripcion_rica = (
            '## Arquitectura Serverless\n'
            'Plataforma construida en AWS con Lambda en Python, DynamoDB, Amazon Bedrock y frontend en React '
            'con Vite desplegado en Amplify. Incluye pipeline CI/CD, pruebas automatizadas, mitigación XSS '
            'y validación estricta en servidor para proteger los endpoints REST.'
        )
        alto = lf.evaluar_respaldo_estricto(
            'CHERO-NIX Cloud Audit',
            descripcion_rica,
            'AWS, Lambda, DynamoDB, Bedrock, React, Vite',
            'https://github.com/y-quinN1/CHERO-NIX',
        )
        self.assertEqual(alto['estado'], 'LISTA BLANCA')
        self.assertGreaterEqual(alto['score'], 65)


class TestLambdaHandler(unittest.TestCase):
    def test_options_devuelve_200(self):
        res = lf.lambda_handler(build_event('OPTIONS'), None)
        self.assertEqual(res['statusCode'], 200)
        self.assertEqual(json.loads(res['body']), {'ok': True})

    def test_get_ordena_publicaciones_por_fecha_descendente(self):
        mock_items = [
            {'id': '1', 'fecha': '2026-12-10T10:00:00+00:00', 'prestigio': Decimal('50')},
            {'id': '2', 'fecha': '2026-12-14T10:00:00+00:00', 'prestigio': Decimal('90')},
        ]
        with patch.object(lf, 'tabla') as mock_tabla:
            mock_tabla.scan.return_value = {'Items': mock_items}
            res = lf.lambda_handler(build_event('GET'), None)

        self.assertEqual(res['statusCode'], 200)
        cuerpo = json.loads(res['body'])
        self.assertEqual([item['id'] for item in cuerpo], ['2', '1'])
        self.assertEqual(cuerpo[0]['prestigio'], 90)

    def test_post_rechaza_payload_demasiado_grande(self):
        res = lf.lambda_handler(build_event('POST', 'x' * 16385), None)
        self.assertEqual(res['statusCode'], 413)

    def test_votar_calcula_puntos_en_servidor_y_rechaza_criterio_invalido(self):
        with patch.object(lf, 'tabla') as mock_tabla:
            invalido = lf.lambda_handler(
                build_event('POST', {'accion': 'votar', 'id': 'post-1', 'criterio': 'Inventado'}),
                None,
            )
            self.assertEqual(invalido['statusCode'], 400)
            mock_tabla.update_item.assert_not_called()

            mock_tabla.update_item.return_value = {'Attributes': {'prestigio': Decimal('85')}}
            valido = lf.lambda_handler(
                build_event(
                    'POST',
                    {
                        'accion': 'votar',
                        'id': 'post-1',
                        'criterio': 'Arquitectura y Seguridad',
                        'delta': 99999,  # Debe ignorarse en servidor
                    },
                ),
                None,
            )
            self.assertEqual(valido['statusCode'], 200)
            _, kwargs = mock_tabla.update_item.call_args
            self.assertEqual(kwargs['ExpressionAttributeValues'][':val'], 15)

    def test_eliminar_verifica_autoria(self):
        with patch.object(lf, 'tabla') as mock_tabla:
            mock_tabla.get_item.return_value = {'Item': {'id': 'p1', 'autor': 'Alice_Dev'}}

            intruso = lf.lambda_handler(
                build_event('POST', {'accion': 'eliminar', 'id': 'p1', 'autor': 'Bob_Dev'}),
                None,
            )
            self.assertEqual(intruso['statusCode'], 403)
            mock_tabla.delete_item.assert_not_called()

            duena = lf.lambda_handler(
                build_event('POST', {'accion': 'eliminar', 'id': 'p1', 'autor': 'alice_dev'}),
                None,
            )
            self.assertEqual(duena['statusCode'], 200)
            mock_tabla.delete_item.assert_called_once_with(Key={'id': 'p1'})

    def test_crear_texto_corto_no_invoca_bedrock(self):
        with patch.object(lf, 'tabla') as mock_tabla, patch.object(lf, 'bedrock') as mock_bedrock:
            res = lf.lambda_handler(
                build_event(
                    'POST',
                    {
                        'accion': 'crear',
                        'autor': 'Tester',
                        'titulo': 'Demo rápida',
                        'descripcion': 'solo cuatro palabras aquí',
                    },
                ),
                None,
            )
            self.assertEqual(res['statusCode'], 200)
            mock_bedrock.converse.assert_not_called()
            mock_tabla.put_item.assert_called_once()
            creado = json.loads(res['body'])
            self.assertEqual(creado['auditoria']['estado'], 'EN OBSERVACIÓN')

    def test_crear_con_bedrock_parsea_json_envuelto_en_markdown(self):
        respuesta_bedrock = {
            'output': {
                'message': {
                    'content': [
                        {
                            'text': (
                                '```json\n'
                                '{"estado": "LISTA BLANCA", "score": 91, '
                                '"diagnostico": "Arquitectura serverless sólida con DynamoDB y CI/CD.", '
                                '"insignia": "Cloud Architect"}\n'
                                '```'
                            )
                        }
                    ]
                }
            }
        }
        descripcion = (
            'API serverless construida con AWS Lambda en Python 3.12, almacenamiento en Amazon DynamoDB '
            'y auditoría automatizada mediante Amazon Bedrock con validación anti prompt injection.'
        )
        with patch.object(lf, 'tabla') as mock_tabla, patch.object(lf, 'bedrock') as mock_bedrock:
            mock_bedrock.converse.return_value = respuesta_bedrock
            res = lf.lambda_handler(
                build_event(
                    'POST',
                    {
                        'accion': 'crear',
                        'autor': 'y-quinN1',
                        'rol': 'Cloud Architect',
                        'titulo': 'CHERO-NIX Serverless Backend',
                        'descripcion': descripcion,
                        'stack': 'AWS Lambda, DynamoDB, Bedrock, Python',
                        'url_descarga': 'https://github.com/y-quinN1/CHERO-NIX',
                    },
                ),
                None,
            )

        self.assertEqual(res['statusCode'], 200)
        mock_bedrock.converse.assert_called_once()
        mock_tabla.put_item.assert_called_once()
        creado = json.loads(res['body'])
        self.assertEqual(creado['auditoria']['score'], 91)
        self.assertEqual(creado['auditoria']['estado'], 'LISTA BLANCA')
        self.assertEqual(creado['auditoria']['insignia'], 'Cloud Architect')
        self.assertEqual(creado['prestigio'], 91)

    def test_crear_usa_respaldo_si_bedrock_falla(self):
        descripcion = (
            'Sistema distribuido en AWS Lambda con DynamoDB, React, Vite y pipeline CI/CD automatizado '
            'con pruebas de seguridad y sanitización XSS estricta en cliente y servidor.'
        )
        with patch.object(lf, 'tabla') as mock_tabla, patch.object(lf, 'bedrock') as mock_bedrock:
            mock_bedrock.converse.side_effect = RuntimeError('Bedrock timeout')
            res = lf.lambda_handler(
                build_event(
                    'POST',
                    {
                        'accion': 'crear',
                        'autor': 'y-quinN1',
                        'titulo': 'Servicio Resiliente',
                        'descripcion': descripcion,
                        'stack': 'AWS, Python, React',
                        'url_descarga': 'https://github.com/y-quinN1/CHERO-NIX',
                    },
                ),
                None,
            )

        self.assertEqual(res['statusCode'], 200)
        mock_tabla.put_item.assert_called_once()
        creado = json.loads(res['body'])
        self.assertGreaterEqual(creado['auditoria']['score'], 18)


if __name__ == '__main__':
    unittest.main()
