from django.contrib.auth import login, logout
from django.contrib.auth.decorators import login_required
from django.contrib.auth.forms import AuthenticationForm, UserCreationForm
from django.shortcuts import redirect, render
from django.utils.http import url_has_allowed_host_and_scheme

from store.models import Order


class SignupForm(UserCreationForm):
    class Meta(UserCreationForm.Meta):
        fields = ('username', 'email')

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        self.fields['email'].required = True
        for field in self.fields.values():
            field.help_text = ''


def index(request):
    return render(request, 'frontend/index.html', {'active_page': 'home', 'active_header': 'home-header'})


def shop(request):
    return render(request, 'frontend/shop.html', {'active_page': 'shop'})


def about(request):
    return render(request, 'frontend/about.html', {'active_page': 'about'})


def contact(request):
    return render(request, 'frontend/contact.html', {'active_page': 'contact'})


def cart(request):
    return render(request, 'frontend/cart.html', {'active_page': 'cart'})


def login_view(request):
    form = AuthenticationForm(request, data=request.POST or None)
    if request.method == 'POST' and form.is_valid():
        login(request, form.get_user())
        next_url = request.POST.get('next') or request.GET.get('next')
        if next_url and url_has_allowed_host_and_scheme(
            next_url,
            allowed_hosts={request.get_host()},
            require_https=request.is_secure(),
        ):
            return redirect(next_url)
        return redirect('frontend:profile')
    return render(request, 'frontend/login.html', {
        'active_page': 'login',
        'form': form,
    })


def signup_view(request):
    form = SignupForm(request.POST or None)
    if request.method == 'POST' and form.is_valid():
        user = form.save()
        Order.objects.filter(user__isnull=True, customer_email__iexact=user.email).update(user=user)
        login(request, user)
        return redirect('frontend:profile')
    return render(request, 'frontend/signup.html', {
        'active_page': 'signup',
        'form': form,
    })


@login_required(login_url='frontend:login')
def profile(request):
    return render(request, 'frontend/profile.html', {
        'active_page': 'profile',
    })


def logout_view(request):
    logout(request)
    return redirect('frontend:index')


@login_required(login_url='frontend:login')
def checkout(request):
    return render(request, 'frontend/checkout.html', {'active_page': 'checkout'})


@login_required(login_url='frontend:login')
def checkout_success(request, order_number):
    order = Order.objects.prefetch_related('items').filter(
        order_number=order_number,
        user=request.user,
    ).first()
    if order is None:
        return redirect('frontend:orders')
    return render(request, 'frontend/checkout-success.html', {
        'active_page': 'checkout',
        'order': order,
    })


@login_required(login_url='frontend:login')
def orders(request):
    order_list = Order.objects.filter(user=request.user).prefetch_related('items')
    return render(request, 'frontend/orders.html', {
        'active_page': 'orders',
        'orders': order_list,
    })


@login_required(login_url='frontend:login')
def order_detail(request, order_number):
    order = Order.objects.filter(user=request.user).prefetch_related('items').filter(order_number=order_number).first()
    if order is None:
        return redirect('frontend:orders')
    return render(request, 'frontend/order-detail.html', {
        'active_page': 'orders',
        'order': order,
    })
