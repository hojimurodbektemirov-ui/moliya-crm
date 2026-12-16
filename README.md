# Moliya CRM — shaxsiy moliya boshqaruvi

"Liquid glass" uslubidagi shaxsiy moliya CRM. Monarch Money, YNAB va Copilot Money kabi ilovalardan g'oyalar olingan, interfeys esa o'zbek tilida.

## Imkoniyatlar

| Bo'lim | Nima qiladi |
|---|---|
| **Boshqaruv paneli** | Sof boylik, oylik daromad/xarajat, tejash darajasi, pul oqimi grafigi, xarajatlar tarkibi, aqlli maslahat |
| **Tranzaksiyalar** | Daromad, xarajat, hisoblar orasida o'tkazma; qidiruv, filtrlar, CSV eksport |
| **Hisoblar** | Naqd pul, Uzcard/Humo kartalar, jamg'arma, investitsiya; har biri uchun 30 kunlik balans grafigi |
| **Byudjet** | Kategoriyalar bo'yicha oylik limit, kunlik sarflash mumkin bo'lgan summa, 3 oylik o'rtachaga asoslangan tavsiya |
| **Maqsadlar** | Pul yig'ish maqsadlari, muddatga qarab "oyiga qancha" hisob-kitobi |
| **Yordamchi** | Chat: "bu oy qancha sarfladim?", "maqsadlarimga qachon yetaman?" kabi savollarga javob; "korzinka 185 ming", "taksi 32k naqd", "maosh 9,5 mln" deb yozsangiz, tranzaksiya qoralamasini tayyorlaydi. Hammasi brauzerda, tashqi serverga hech narsa yuborilmaydi |
| **Tejash markazi** | 50/30/20 qoidasi bo'yicha tahlil, "agar kamaytirsam" simulyatori (maqsadlarga necha oy oldin yetishingiz), tavsiyalar, obunalar auditi |
| **Xaridlar rejasi** | Sudrab o'tkaziladigan pipeline taxtasi: G'oya → Pul yig'ilmoqda → Olishga tayyor → Sotib olindi; xarid avtomatik xarajatga yoziladi |
| **Doimiy to'lovlar** | Ijara, internet, obunalar; kalendar; "To'landi" bosilsa xarajat avtomatik yoziladi |
| **Qarzlar** | Kimga qarz berdingiz / kimdan oldingiz, qisman to'lovlar, muddati o'tganlar haqida ogohlantirish |
| **Hisobotlar** | 3/6/12 oylik tahlil, kategoriya trendlari, eng ko'p pul ketgan joylar, hafta kunlari bo'yicha xarajat |
| **Sozlamalar** | Tungi/kunduzgi rejim, valyuta (UZS, USD, EUR, RUB), kategoriyalar, JSON zaxira nusxa va tiklash |

**Ko'rinish paneli:** 4 xil shisha uslubi (Aurora, Muzlik, Billur, Sutli), 5 ta rang palitrasi yoki o'z rangingiz, shisha xiraligi, burchaklar, matn o'lchami, zichlik, 10 ta tayyor mavzu, menyu: ochiq panel, yig'ilgan panel, suzuvchi dock (yaqinlashganda kattalashadi) yoki yuqori tablar, animatsiyalarni o'chirish. Tungi rejim bosilgan joydan doira bo'lib ochiladi.

**Tezkor ish:** `Ctrl/⌘ + K` buyruqlar paneli (bo'limlar, amallar, tranzaksiya, maqsad, qarz va rejalar bo'yicha qidiruv), qo'ng'iroqcha ostida bildirishnomalar (muddati o'tgan to'lovlar, oshgan byudjetlar, yaqinlashgan qarz muddatlari).

**Dizayn:** shaffof (frosted glass) yig'iladigan yon panel, menyu bo'ylab "suyuq" cho'zilib harakatlanadigan shisha indikator, glass toggle/tab/slider, tungi rejim, animatsiyali grafiklar.

**Tezkor tugmalar:** `Ctrl/⌘ + K` — qidiruv, `N` — xarajat qo'shish, `D` — daromad qo'shish, `[` — yon panelni yig'ish, `Esc` — oynani yopish.

**Maxfiylik:** barcha ma'lumotlar faqat brauzeringizda (localStorage) saqlanadi, hech qayerga yuborilmaydi. Muntazam ravishda Sozlamalar → "Zaxira nusxa" orqali JSON yuklab oling.

## Ishga tushirish

```bash
npm install
npm run dev          # http://localhost:5173
npm run build        # dist/ — istalgan statik hostingga (Vercel, Netlify, GitHub Pages)
```

Jonli sayt: https://hojimurodbektemirov-ui.github.io/moliya-crm/ (har bir `main` push'da avtomatik yangilanadi)

```bash
npm run build:single # dist-single/index.html — bitta fayl, internetsiz ham ochiladi
```

Texnologiyalar: React 19, TypeScript, Vite, lucide-react. Grafiklar tashqi kutubxonasiz, SVG'da yozilgan.
