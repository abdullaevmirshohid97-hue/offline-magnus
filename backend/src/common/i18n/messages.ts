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
  'validation.required': {
    en: 'This field is required',
    ru: 'Это поле обязательно',
    uz: 'Bu maydon talab qilinadi',
  },
};

export function t(key: string, lang?: string): string {
  const l = (lang || 'en').substring(0, 2).toLowerCase() as Lang;
  const msg = messages[key];
  if (!msg) return key;
  return msg[l] || msg.en || key;
}

export function getLangFromHeader(acceptLanguage?: string): string {
  if (!acceptLanguage) return 'en';
  const primary = acceptLanguage.split(',')[0].trim().substring(0, 2).toLowerCase();
  if (['uz', 'ru', 'en'].includes(primary)) return primary;
  return 'en';
}
