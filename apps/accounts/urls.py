from django.urls import path

from . import views

urlpatterns = [
    path("register", views.RegisterView.as_view(), name="auth-register"),
    path("register-owner", views.OwnerRegisterView.as_view(), name="auth-register-owner"),
    path("verify-email", views.VerifyEmailView.as_view(), name="auth-verify-email"),
    path("resend-verification", views.ResendVerificationView.as_view(), name="auth-resend-verification"),
    path("login", views.LoginView.as_view(), name="auth-login"),
    path("login/verify", views.LoginVerifyView.as_view(), name="auth-login-verify"),
    path("login/resend", views.LoginResendView.as_view(), name="auth-login-resend"),
    path("password-reset", views.PasswordResetRequestView.as_view(), name="auth-password-reset"),
    path("password-reset/confirm", views.PasswordResetConfirmView.as_view(), name="auth-password-reset-confirm"),
    path("refresh", views.RefreshView.as_view(), name="auth-refresh"),
    path("logout", views.LogoutView.as_view(), name="auth-logout"),
    path("me", views.MeView.as_view(), name="auth-me"),
    path("change-password", views.ChangePasswordView.as_view(), name="auth-change-password"),
]
