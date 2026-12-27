import type { Gallery } from './types';

/** Owned by the round-6 batteries agent. Drawings are SolarMind-XR own work (CC BY 4.0). */
export const gallery: Gallery = {
  lfp: [
    { file: 'lfp.jpg', credit: 'تصوير: فريق المشروع — CC BY 4.0', caption: 'بطارية ليثيوم LiFePO4 جدارية بجهد 48 V: في واجهتها شاشة تعرض نسبة الشحن والإنذارات، وشريط ضوئي يبيّن حالتها.' },
    { file: 'lfp-types.jpg', credit: 'رسم المشروع — CC BY 4.0', caption: 'ثلاثة أنواع شائعة: وحدة رفّ 48 V بسعة 100 Ah، ووحدة جدارية 48 V بسعة 200 Ah، وبطارية 12.8 V بسعة 100 Ah. الأبعاد والأوزان أمثلة تقريبية.' },
    { file: 'lfp-16s.jpg', credit: 'رسم المشروع — CC BY 4.0', caption: 'داخل بطارية 48 V ست عشرة خلية على التوالي: 16 × 3.2 V = 51.2 V، ونظام BMS يقرأ جهد كل خلية بسلك رفيع.' },
    { file: 'bms-block.jpg', credit: 'رسم المشروع — CC BY 4.0', caption: 'العاكس يتبع حدود نظام BMS: نضبط حدّ التفريغ فيه 90 A، أقل من حدّ BMS وهو 100 A.' },
  ],
  bms: [
    { file: 'bms-block.jpg', credit: 'رسم المشروع — CC BY 4.0', caption: 'موقع نظام BMS: بين الخلايا وأداة الفصل، ويتصل بالعاكس بخط CAN أو RS485 ليخبره بحدود الشحن والتفريغ.' },
    { file: 'bms-flow.jpg', credit: 'رسم المشروع — CC BY 4.0', caption: 'كيف يقرّر: يقيس الحرارة وجهد كل خلية والتيار، ثم يسمح أو يحدّ أو يفصل.' },
    { file: 'lfp-16s.jpg', credit: 'رسم المشروع — CC BY 4.0', caption: 'أسلاك القياس الرفيعة: سلك لكل خلية من الخلايا الست عشرة، فيعرف نظام BMS جهد كل خلية وحدها ويوازن بينها.' },
  ],
  tubular: [
    { file: 'tubular-bank.jpg', credit: 'رسم المشروع — CC BY 4.0', caption: 'بنك 48 V من أربع بطاريات أنبوبية 12 V على التوالي: تُجمع الجهود وتبقى السعة 200 Ah، وتيار الشحن نحو 20 A.' },
    { file: 'tubular-plates.jpg', credit: 'رسم المشروع — CC BY 4.0', caption: 'سرّ البطارية الأنبوبية: المادة الفعّالة محفوظة داخل أنابيب من نسيج مثقّب، فلا تتساقط كما في اللوح المسطّح لبطارية السيارة.' },
  ],
};
