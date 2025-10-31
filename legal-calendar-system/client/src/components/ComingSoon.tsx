import { useTranslation } from 'react-i18next';
import { Mail, MapPin } from 'lucide-react';

export default function ComingSoon() {
  const { t, i18n } = useTranslation();
  const isRTL = i18n.language === 'ar';

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-900 via-blue-800 to-slate-900 flex items-center justify-center p-4 sm:p-6 md:p-8" dir={isRTL ? 'rtl' : 'ltr'}>
      <div className="max-w-4xl w-full text-center">
        {/* Logo */}
        <div className="flex justify-center mb-8 sm:mb-10 md:mb-12">
          <div className="bg-white rounded-xl sm:rounded-2xl p-4 sm:p-5 md:p-6 shadow-2xl">
            <img 
              src="/landing/logo.png" 
              alt="Advocate Box" 
              className="h-16 sm:h-20 md:h-24 object-contain"
            />
          </div>
        </div>

        {/* Main Content */}
        <div className="bg-white/95 backdrop-blur-sm rounded-2xl sm:rounded-3xl p-6 sm:p-8 md:p-12 shadow-2xl border border-white/20">
          <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-bold text-slate-900 mb-3 sm:mb-4">
            {isRTL ? 'صندوق المحامي' : 'Advocate Box'}
          </h1>
          
          <div className="h-1 w-24 sm:w-28 md:w-32 bg-gradient-to-r from-blue-600 to-purple-600 mx-auto mb-6 sm:mb-7 md:mb-8 rounded-full"></div>
          
          <h2 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-bold mb-4 sm:mb-5 md:mb-6">
            <span className="bg-gradient-to-r from-blue-400 via-purple-400 to-pink-400 bg-clip-text text-transparent">
              {isRTL ? 'قريباً' : 'Coming Soon'}
            </span>
          </h2>
          
          <p className="text-base sm:text-lg md:text-xl text-slate-700 mb-6 sm:mb-7 md:mb-8 max-w-2xl mx-auto leading-relaxed px-2">
            {isRTL 
              ? 'نحن نعمل على إطلاق منصة إدارة القضايا القانونية الأكثر تطوراً. نظام شامل لإدارة القضايا والعملاء والمواعيد والمستندات.'
              : 'We are working on launching the most advanced legal case management platform. A comprehensive system for managing cases, clients, appointments, and documents.'
            }
          </p>

          {/* Contact Information */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5 md:gap-6 mt-8 sm:mt-10 md:mt-12 max-w-2xl mx-auto">
            <div className="bg-gradient-to-br from-blue-50 to-white rounded-lg sm:rounded-xl p-5 sm:p-6 border border-blue-200 hover:border-blue-400 hover:shadow-lg transition-all">
              <Mail className="h-7 w-7 sm:h-8 sm:w-8 text-blue-600 mx-auto mb-2 sm:mb-3" />
              <h3 className="text-slate-900 font-semibold mb-1 sm:mb-2 text-sm sm:text-base">
                {isRTL ? 'البريد الإلكتروني' : 'Email'}
              </h3>
              <p className="text-slate-600 text-xs sm:text-sm break-all">info@advocatebox.com</p>
            </div>

            <div className="bg-gradient-to-br from-blue-50 to-white rounded-lg sm:rounded-xl p-5 sm:p-6 border border-blue-200 hover:border-blue-400 hover:shadow-lg transition-all">
              <MapPin className="h-7 w-7 sm:h-8 sm:w-8 text-blue-600 mx-auto mb-2 sm:mb-3" />
              <h3 className="text-slate-900 font-semibold mb-1 sm:mb-2 text-sm sm:text-base">
                {isRTL ? 'الموقع' : 'Location'}
              </h3>
              <p className="text-slate-600 text-xs sm:text-sm">
                {isRTL ? 'الإمارات العربية المتحدة' : 'United Arab Emirates'}
              </p>
            </div>
          </div>

          {/* Footer Note */}
          <div className="mt-8 sm:mt-10 md:mt-12 pt-6 sm:pt-7 md:pt-8 border-t border-slate-200">
            <p className="text-slate-500 text-xs sm:text-sm px-2">
              {isRTL 
                ? 'للاستفسارات والحجوزات المبكرة، يرجى التواصل معنا'
                : 'For inquiries and early reservations, please contact us'
              }
            </p>
          </div>
        </div>

        {/* Copyright */}
        <p className="text-white text-xs sm:text-sm mt-6 sm:mt-7 md:mt-8 drop-shadow-lg">
          © 2025 Advocate Box. {isRTL ? 'جميع الحقوق محفوظة' : 'All rights reserved'}.
        </p>
      </div>
    </div>
  );
}
