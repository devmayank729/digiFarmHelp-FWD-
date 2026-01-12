const translations = {
  en: {
    home: 'Home',
    marketplace: 'Marketplace',
    services: 'Services',
    weather: 'Weather',
    govtSchemes: 'Govt Schemes',
    login: 'Login',
    register: 'Register',
    logout: 'Logout',
    dashboard: 'Dashboard',
    iotControl: 'IoT Control',
    cropRecommendation: 'Crop Recommendation',
    buyProducts: 'Buy Products',
    sellCrops: 'Sell Crops',
    hireLabour: 'Hire Labour',
    livestockMarket: 'Livestock Market',
    farmServices: 'Farm Services',
    kccHelp: 'KCC Help',
    madeInIndia: '🇮🇳 Made with ❤️ in India.'
  },
  hi: {
    home: 'होम',
    marketplace: 'बाज़ार',
    services: 'सेवाएं',
    weather: 'मौसम',
    govtSchemes: 'सरकारी योजनाएं',
    login: 'लॉगिन',
    register: 'रजिस्टर',
    logout: 'लॉगआउट',
    dashboard: 'डैशबोर्ड',
    iotControl: 'IoT नियंत्रण',
    cropRecommendation: 'फसल सुझाव',
    buyProducts: 'उत्पाद खरीदें',
    sellCrops: 'फसल बेचें',
    hireLabour: 'मजदूर किराए पर लें',
    livestockMarket: 'पशु बाज़ार',
    farmServices: 'खेत सेवाएं',
    kccHelp: 'KCC सहायता',
    madeInIndia: '🇮🇳 भारत में ❤️ से बनाया गया।'
  },
  kn: {
    home: 'ಮುಖಪುಟ',
    marketplace: 'ಮಾರುಕಟ್ಟೆ',
    services: 'ಸೇವೆಗಳು',
    weather: 'ಹವಾಮಾನ',
    govtSchemes: 'ಸರ್ಕಾರಿ ಯೋಜನೆಗಳು',
    login: 'ಲಾಗಿನ್',
    register: 'ನೋಂದಣಿ',
    logout: 'ಲಾಗ್ ಔಟ್',
    dashboard: 'ಡ್ಯಾಶ್‌ಬೋರ್ಡ್',
    iotControl: 'IoT ನಿಯಂತ್ರಣ',
    cropRecommendation: 'ಬೆಳೆ ಶಿಫಾರಸು',
    buyProducts: 'ಉತ್ಪನ್ನಗಳನ್ನು ಖರೀದಿಸಿ',
    sellCrops: 'ಬೆಳೆಗಳನ್ನು ಮಾರಾಟ ಮಾಡಿ',
    hireLabour: 'ಕಾರ್ಮಿಕರನ್ನು ನೇಮಿಸಿ',
    livestockMarket: 'ಪಶು ಮಾರುಕಟ್ಟೆ',
    farmServices: 'ಕೃಷಿ ಸೇವೆಗಳು',
    kccHelp: 'KCC ಸಹಾಯ',
    madeInIndia: '🇮🇳 ಭಾರತದಲ್ಲಿ ❤️ ನಿಂದ ಮಾಡಲಾಗಿದೆ।'
  }
};

function t(key) {
  const lang = localStorage.getItem('language') || 'en';
  return translations[lang]?.[key] || translations.en[key] || key;
}

function updatePageLanguage() {
  const lang = localStorage.getItem('language') || 'en';
  document.querySelectorAll('[data-translate]').forEach(el => {
    const key = el.getAttribute('data-translate');
    el.textContent = t(key);
  });
}

