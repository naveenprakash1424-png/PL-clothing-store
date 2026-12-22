from django.contrib.auth import get_user_model
from django.test import TestCase
from django.urls import reverse


class CheckoutAuthenticationTests(TestCase):
    def test_checkout_redirects_guests_to_sign_in_with_return_url(self):
        response = self.client.get(reverse('frontend:checkout'))

        self.assertRedirects(
            response,
            f"{reverse('frontend:login')}?next={reverse('frontend:checkout')}",
            fetch_redirect_response=False,
        )

    def test_sign_in_returns_user_to_checkout(self):
        user = get_user_model().objects.create_user(
            username='customer',
            email='customer@example.com',
            password='StrongPassword!123',
        )

        response = self.client.post(
            f"{reverse('frontend:login')}?next={reverse('frontend:checkout')}",
            {'username': user.username, 'password': 'StrongPassword!123'},
        )

        self.assertRedirects(response, reverse('frontend:checkout'), fetch_redirect_response=False)
