import os
import unittest

os.environ['SKIP_MONGO_ON_INIT'] = 'true'
os.environ['AI_SERVICE_SECRET'] = 'test_secret_123'

from app import app  # noqa: E402


class AiServiceTestCase(unittest.TestCase):
    def setUp(self):
        self.client = app.test_client()

    def test_health_endpoint(self):
        res = self.client.get('/health')
        self.assertEqual(res.status_code, 200)
        data = res.get_json()
        self.assertEqual(data['status'], 'ok')
        self.assertTrue(data['modelReady'])
        self.assertGreaterEqual(data['knownLocationsCount'], 12)

    def test_locations_endpoint(self):
        res = self.client.get('/locations')
        self.assertEqual(res.status_code, 200)
        data = res.get_json()
        names = [item['location'] for item in data['locations']]
        self.assertIn('Kilimani', names)
        self.assertIn('Karen', names)

    def test_predict_known_location_and_monotonic_scaling(self):
        small_res = self.client.post('/predict', json={
            'sizeAcres': 0.5,
            'locationWard': 'karen ward',
            'askingPrice': 19000000,
        })
        self.assertEqual(small_res.status_code, 200)
        small_data = small_res.get_json()
        self.assertTrue(small_data['areaKnown'])
        self.assertEqual(small_data['matchedLocation'], 'Karen')
        self.assertGreaterEqual(small_data['confidence'], 72)

        large_res = self.client.post('/predict', json={
            'sizeAcres': 2.0,
            'locationWard': 'Karen',
            'askingPrice': 68000000,
        })
        self.assertEqual(large_res.status_code, 200)
        large_data = large_res.get_json()
        self.assertGreater(large_data['predictedPrice'], small_data['predictedPrice'])

    def test_predict_unknown_location_low_confidence(self):
        res = self.client.post('/predict', json={
            'sizeAcres': 1.0,
            'locationWard': 'Turkana Rural',
            'askingPrice': 5000000,
        })
        self.assertEqual(res.status_code, 200)
        data = res.get_json()
        self.assertFalse(data['areaKnown'])
        self.assertEqual(data['confidence'], 45)

    def test_predict_invalid_inputs_return_400(self):
        res = self.client.post('/predict', json={
            'sizeAcres': -1,
            'locationWard': 'Kilimani',
            'askingPrice': 1000000,
        })
        self.assertEqual(res.status_code, 400)

        res2 = self.client.post('/predict', json={
            'sizeAcres': 0.5,
            'locationWard': '',
            'askingPrice': 1000000,
        })
        self.assertEqual(res2.status_code, 400)

    def test_retrain_requires_secret_when_configured(self):
        unauth = self.client.post('/retrain')
        self.assertEqual(unauth.status_code, 401)

        auth = self.client.post('/retrain', headers={'X-AI-Secret': 'test_secret_123'})
        self.assertEqual(auth.status_code, 200)


if __name__ == '__main__':
    unittest.main()
