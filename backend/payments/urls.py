from django.urls import path

from .views import (
    AdminPaymentListView,
    CreateRazorpayOrderView,
    PaymentFailedView,
    RazorpayWebhookView,
    VerifyRazorpayPaymentView,
)

app_name = 'payments'

urlpatterns = [
    path('admin/', AdminPaymentListView.as_view(), name='admin-payment-list'),
    path('create-order/', CreateRazorpayOrderView.as_view(), name='razorpay-create-order'),
    path('verify/', VerifyRazorpayPaymentView.as_view(), name='razorpay-verify'),
    path('failed/', PaymentFailedView.as_view(), name='razorpay-failed'),
    path('webhook/', RazorpayWebhookView.as_view(), name='razorpay-webhook'),
]
