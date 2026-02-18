type Lang = 'en' | 'ru' | 'uz';

const messages: Record<string, Record<Lang, string>> = {
  'patient.notFound': {
    en: 'Patient not found',
    ru: 'Пациент не найден',
    uz: 'Bemor topilmadi',
  },
  'invoice.notFound': {
    en: 'Invoice not found',
    ru: 'Счёт не найден',
    uz: 'Hisob-faktura topilmadi',
  },
  'payment.exceedsBalance': {
    en: 'Payment exceeds remaining balance',
    ru: 'Платёж превышает оставшуюся сумму',
    uz: "To'lov qoldiq summadan oshib ketdi",
  },
  'payment.cancelledInvoice': {
    en: 'Cannot pay cancelled invoice',
    ru: 'Невозможно оплатить отменённый счёт',
    uz: 'Bekor qilingan fakturani to\'lash mumkin emas',
  },
  'billing.noProcedures': {
    en: 'At least one procedure is required',
    ru: 'Необходимо указать хотя бы одну процедуру',
    uz: 'Kamida bitta protsedura kerak',
  },
  'billing.exceedsTotal': {
    en: 'Payment exceeds invoice total',
    ru: 'Платёж превышает сумму счёта',
    uz: "To'lov faktura summasidan oshib ketdi",
  },
  'doctor.notFoundOrInactive': {
    en: 'Doctor not found or inactive',
    ru: 'Врач не найден или неактивен',
    uz: 'Shifokor topilmadi yoki nofaol',
  },
  'procedure.notFound': {
    en: 'Procedure not found',
    ru: 'Процедура не найдена',
    uz: 'Protsedura topilmadi',
  },
  'room.notFound': {
    en: 'Room not found',
    ru: 'Палата не найдена',
    uz: 'Xona topilmadi',
  },
  'admission.notFound': {
    en: 'Admission not found',
    ru: 'Госпитализация не найдена',
    uz: 'Qabul topilmadi',
  },
  'user.notFound': {
    en: 'User not found',
    ru: 'Пользователь не найден',
    uz: 'Foydalanuvchi topilmadi',
  },
  'auth.invalidCredentials': {
    en: 'Invalid credentials',
    ru: 'Неверные данные для входа',
    uz: "Noto'g'ri ma'lumotlar",
  },
  'auth.accountLocked': {
    en: 'Account is locked',
    ru: 'Аккаунт заблокирован',
    uz: 'Hisob bloklangan',
  },
  'auth.tokenExpired': {
    en: 'Token expired',
    ru: 'Токен истёк',
    uz: 'Token muddati tugagan',
  },
  'auth.emailTaken': {
    en: 'Username already registered',
    ru: 'Логин уже зарегистрирован',
    uz: 'Login allaqachon ro\'yxatdan o\'tgan',
  },
  'validation.required': {
    en: 'This field is required',
    ru: 'Это поле обязательно',
    uz: 'Bu maydon talab qilinadi',
  },
  'auth.accountLockedMinutes': {
    en: 'Account locked for {minutes} minutes',
    ru: 'Аккаунт заблокирован на {minutes} минут',
    uz: 'Hisob {minutes} daqiqaga bloklangan',
  },
  'auth.passwordPolicy': {
    en: 'Password must be at least 8 characters with uppercase, lowercase, and number',
    ru: 'Пароль должен содержать минимум 8 символов, заглавные, строчные буквы и цифру',
    uz: 'Parol kamida 8 ta belgidan iborat bo\'lib, katta, kichik harf va raqam bo\'lishi kerak',
  },
  'auth.mustChangePassword': {
    en: 'You must change your password before continuing',
    ru: 'Вы должны сменить пароль перед продолжением',
    uz: 'Davom etishdan oldin parolni o\'zgartirishingiz kerak',
  },
  'auth.passwordChanged': {
    en: 'Password changed successfully',
    ru: 'Пароль успешно изменён',
    uz: 'Parol muvaffaqiyatli o\'zgartirildi',
  },
  'auth.oldPasswordInvalid': {
    en: 'Current password is incorrect',
    ru: 'Текущий пароль неверен',
    uz: 'Joriy parol noto\'g\'ri',
  },
  'auth.passwordSameAsOld': {
    en: 'New password must differ from the old one',
    ru: 'Новый пароль должен отличаться от старого',
    uz: 'Yangi parol eskisidan farq qilishi kerak',
  },
  'auth.mfaRequired': {
    en: 'MFA verification required',
    ru: 'Требуется проверка MFA',
    uz: 'MFA tekshiruvi talab qilinadi',
  },
  'auth.mfaInvalidCode': {
    en: 'Invalid MFA code',
    ru: 'Неверный код MFA',
    uz: 'MFA kodi noto\'g\'ri',
  },
  'auth.mfaEnabled': {
    en: 'MFA enabled successfully',
    ru: 'MFA успешно включена',
    uz: 'MFA muvaffaqiyatli yoqildi',
  },
  'auth.mfaDisabled': {
    en: 'MFA disabled successfully',
    ru: 'MFA успешно отключена',
    uz: 'MFA muvaffaqiyatli o\'chirildi',
  },
  'auth.forcedReset': {
    en: 'Password reset forced by administrator',
    ru: 'Сброс пароля выполнен администратором',
    uz: 'Parol administrator tomonidan majburiy tiklandi',
  },
  'auth.notDirector': {
    en: 'Only directors can perform this action',
    ru: 'Только директора могут выполнять это действие',
    uz: 'Faqat direktorlar bu amalni bajarishi mumkin',
  },
};

export function t(key: string, lang?: string, params?: Record<string, string | number>): string {
  const l = (lang || 'en').substring(0, 2).toLowerCase() as Lang;
  const msg = messages[key];
  if (!msg) return key;
  let result = msg[l] || msg.en || key;
  if (params) {
    for (const [k, v] of Object.entries(params)) {
      result = result.replace(`{${k}}`, String(v));
    }
  }
  return result;
}

export function getLangFromHeader(acceptLanguage?: string): string {
  if (!acceptLanguage) return 'en';
  const primary = acceptLanguage.split(',')[0].trim().substring(0, 2).toLowerCase();
  if (['uz', 'ru', 'en'].includes(primary)) return primary;
  return 'en';
}
