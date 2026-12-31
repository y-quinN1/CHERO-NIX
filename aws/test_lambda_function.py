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


class ConditionalCheckFailedException(Exception):
    def __init__(self):
        super().__init__('Conditional check failed')
        self.response = {'Error': {'Code': 'ConditionalCheckFailedException'}}


def build_event(method='GET', body=None):
    raw_body = body
    if isinstance(body, dict):
        raw_body = json.dumps(body)
    return {
        'requestContext': {'http': {'method': method}},
        'body': raw_body,
    }


VALID_VOTER_TOKEN = 'voter_token_seguro_1234567890_abcdef'
VALID_DELETE_TOKEN = 'delete_token_seguro_1234567890_abcdef'
WRONG_DELETE_TOKEN = 'otro_token_distinto_9876543210_zyxwvu'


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

    def test_decimal_encoder_convierte_enteros_flotantes_y_sets(self):
        payload = {'entero': Decimal('85'), 'decimal': Decimal('85.5'), 'set': {'a'}}
        serializado = json.loads(json.dumps(payload, cls=lf.DecimalEncoder))
        self.assertEqual(serializado['entero'], 85)
        self.assertEqual(serializado['decimal'], 85.5)
        self.assertEqual(serializado['set'], ['a'])
        self.assertIsInstance(serializado['entero'], int)
        self.assertIsInstance(serializado['decimal'], float)

    def test_hash_secreto_usa_sha256_con_separacion_de_dominio(self):
        h_delete = lf.hash_secreto(VALID_DELETE_TOKEN, namespace='delete')
        h_voter = lf.hash_secreto(VALID_DELETE_TOKEN, namespace='voter')
        self.assertEqual(len(h_delete), 64)
        self.assertNotEqual(h_delete, VALID_DELETE_TOKEN)
        self.assertNotEqual(h_delete, h_voter)

    def test_validar_token_cliente_rechaza_tokens_cortos_o_con_simbolos(self):
        self.assertEqual(lf.validar_token_cliente('corto'), '')
        self.assertEqual(lf.validar_token_cliente('token con espacios 123456'), '')
        self.assertEqual(lf.validar_token_cliente('token$invalido!1234567890'), '')
        self.assertEqual(lf.validar_token_cliente(VALID_DELETE_TOKEN), VALID_DELETE_TOKEN)

    def test_sanitizar_post_publico_elimina_campos_sensibles(self):
        sucio = {
            'id': 'p1',
            'titulo': 'Proyecto',
            'delete_token_hash': 'hash_privado',
            'delete_token': 'token_en_claro',
            'votos_hashes': {'hash_votante_1'},
        }
        limpio = lf.sanitizar_post_publico(sucio)
        self.assertEqual(limpio, {'id': 'p1', 'titulo': 'Proyecto'})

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

    def test_get_ordena_por_fecha_y_no_filtra_hashes_internos(self):
        mock_items = [
            {
                'id': '1',
                'fecha': '2026-12-10T10:00:00+00:00',
                'prestigio': Decimal('50'),
                'delete_token_hash': 'secreto_1',
                'votos_hashes': {'voter_1'},
            },
            {
                'id': '2',
                'fecha': '2026-12-14T10:00:00+00:00',
                'prestigio': Decimal('90'),
                'delete_token_hash': 'secreto_2',
                'votos_hashes': {'voter_2'},
            },
        ]
        with patch.object(lf, 'tabla') as mock_tabla:
            mock_tabla.scan.return_value = {'Items': mock_items}
            res = lf.lambda_handler(build_event('GET'), None)

        self.assertEqual(res['statusCode'], 200)
        cuerpo = json.loads(res['body'])
        self.assertEqual([item['id'] for item in cuerpo], ['2', '1'])
        self.assertEqual(cuerpo[0]['prestigio'], 90)
        for item in cuerpo:
            self.assertNotIn('delete_token_hash', item)
            self.assertNotIn('votos_hashes', item)
            self.assertNotIn('delete_token', item)

    def test_post_rechaza_payload_demasiado_grande(self):
        res = lf.lambda_handler(build_event('POST', 'x' * 16385), None)
        self.assertEqual(res['statusCode'], 413)

    def test_post_rechaza_json_invalido_y_accion_desconocida(self):
        malo = lf.lambda_handler(build_event('POST', '{json-roto'), None)
        self.assertEqual(malo['statusCode'], 400)

        lista = lf.lambda_handler(build_event('POST', '["no", "objeto"]'), None)
        self.assertEqual(lista['statusCode'], 400)

        desconocida = lf.lambda_handler(build_event('POST', {'accion': 'hackear'}), None)
        self.assertEqual(desconocida['statusCode'], 400)

    def test_votar_calcula_puntos_en_servidor_y_registra_hash_votante(self):
        with patch.object(lf, 'tabla') as mock_tabla:
            invalido = lf.lambda_handler(
                build_event(
                    'POST',
                    {
                        'accion': 'votar',
                        'id': 'post-1',
                        'criterio': 'Inventado',
                        'voter_token': VALID_VOTER_TOKEN,
                    },
                ),
                None,
            )
            self.assertEqual(invalido['statusCode'], 400)
            mock_tabla.update_item.assert_not_called()

            sin_token = lf.lambda_handler(
                build_event(
                    'POST',
                    {'accion': 'votar', 'id': 'post-1', 'criterio': 'Innovación'},
                ),
                None,
            )
            self.assertEqual(sin_token['statusCode'], 400)
            mock_tabla.update_item.assert_not_called()

            mock_tabla.update_item.return_value = {'Attributes': {'prestigio': Decimal('85')}}
            valido = lf.lambda_handler(
                build_event(
                    'POST',
                    {
                        'accion': 'votar',
                        'id': 'post-1',
                        'criterio': 'Arquitectura y Seguridad',
                        'voter_token': VALID_VOTER_TOKEN,
                        'delta': 99999,  # Debe ignorarse en servidor
                    },
                ),
                None,
            )
            self.assertEqual(valido['statusCode'], 200)
            _, kwargs = mock_tabla.update_item.call_args
            expected_voter_hash = lf.hash_secreto(VALID_VOTER_TOKEN, namespace='voter')
            self.assertEqual(kwargs['ExpressionAttributeValues'][':val'], 15)
            self.assertEqual(kwargs['ExpressionAttributeValues'][':vh'], expected_voter_hash)
            self.assertEqual(kwargs['ExpressionAttributeValues'][':vh_set'], {expected_voter_hash})
            self.assertIn('attribute_exists(id)', kwargs['ConditionExpression'])
            self.assertIn('NOT contains(votos_hashes, :vh)', kwargs['ConditionExpression'])

    def test_votar_rechaza_voto_duplicado_con_409_y_post_inexistente_con_404(self):
        with patch.object(lf, 'tabla') as mock_tabla:
            mock_tabla.update_item.side_effect = ConditionalCheckFailedException()
            mock_tabla.get_item.return_value = {'Item': {'id': 'post-1'}}

            duplicado = lf.lambda_handler(
                build_event(
                    'POST',
                    {
                        'accion': 'votar',
                        'id': 'post-1',
                        'criterio': 'Innovación',
                        'voter_token': VALID_VOTER_TOKEN,
                    },
                ),
                None,
            )
            self.assertEqual(duplicado['statusCode'], 409)

            mock_tabla.get_item.return_value = {}
            inexistente = lf.lambda_handler(
                build_event(
                    'POST',
                    {
                        'accion': 'votar',
                        'id': 'post-no-existe',
                        'criterio': 'Innovación',
                        'voter_token': VALID_VOTER_TOKEN,
                    },
                ),
                None,
            )
            self.assertEqual(inexistente['statusCode'], 404)

    def test_eliminar_exige_clave_autoria_sha256_y_rechaza_spoofing_por_autor(self):
        stored_hash = lf.hash_secreto(VALID_DELETE_TOKEN, namespace='delete')
        with patch.object(lf, 'tabla') as mock_tabla:
            mock_tabla.get_item.return_value = {
                'Item': {'id': 'p1', 'autor': 'Alice_Dev', 'delete_token_hash': stored_hash}
            }

            # Intento antiguo solo enviando nombre de autor (spoofing) -> rechazado 400
            solo_autor = lf.lambda_handler(
                build_event('POST', {'accion': 'eliminar', 'id': 'p1', 'autor': 'Alice_Dev'}),
                None,
            )
            self.assertEqual(solo_autor['statusCode'], 400)
            mock_tabla.delete_item.assert_not_called()

            # Intento con clave incorrecta aunque coincida el nombre de autor -> rechazado 403
            clave_falsa = lf.lambda_handler(
                build_event(
                    'POST',
                    {
                        'accion': 'eliminar',
                        'id': 'p1',
                        'autor': 'Alice_Dev',
                        'delete_token': WRONG_DELETE_TOKEN,
                    },
                ),
                None,
            )
            self.assertEqual(clave_falsa['statusCode'], 403)
            mock_tabla.delete_item.assert_not_called()

            # Eliminación legítima con clave correcta -> 200 y condición atómica
            duena = lf.lambda_handler(
                build_event(
                    'POST',
                    {'accion': 'eliminar', 'id': 'p1', 'delete_token': VALID_DELETE_TOKEN},
                ),
                None,
            )
            self.assertEqual(duena['statusCode'], 200)
            mock_tabla.delete_item.assert_called_once_with(
                Key={'id': 'p1'},
                ConditionExpression='delete_token_hash = :h',
                ExpressionAttributeValues={':h': stored_hash},
            )

    def test_eliminar_rechaza_publicacion_heredada_sin_hash(self):
        with patch.object(lf, 'tabla') as mock_tabla:
            mock_tabla.get_item.return_value = {'Item': {'id': 'legacy-1', 'autor': 'Alice_Dev'}}
            res = lf.lambda_handler(
                build_event(
                    'POST',
                    {
                        'accion': 'eliminar',
                        'id': 'legacy-1',
                        'autor': 'Alice_Dev',
                        'delete_token': VALID_DELETE_TOKEN,
                    },
                ),
                None,
            )
            self.assertEqual(res['statusCode'], 403)
            mock_tabla.delete_item.assert_not_called()

    def test_crear_genera_delete_token_y_guarda_solo_hash_sha256(self):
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

            item_guardado = mock_tabla.put_item.call_args.kwargs['Item']
            creado = json.loads(res['body'])

            self.assertIn('delete_token', creado)
            self.assertGreaterEqual(len(creado['delete_token']), 32)
            self.assertNotIn('delete_token_hash', creado)
            self.assertNotIn('delete_token', item_guardado)
            self.assertEqual(
                item_guardado['delete_token_hash'],
                lf.hash_secreto(creado['delete_token'], namespace='delete'),
            )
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
        self.assertIn('delete_token', creado)
        self.assertNotIn('delete_token_hash', creado)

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
