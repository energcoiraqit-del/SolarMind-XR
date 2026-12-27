/**
 * Text drawn into the 3D room (canvas textures): the station's device labels, the safety plate,
 * the inverter's own screen, the wall signs and the whiteboard. Generic safety wording only:
 * no names, logos or brands. English twin: ../en/scene.ts (test/parity.test.ts keeps them in step).
 */
export const scene = {
  /** Station labels, in atlas order (Station.tsx LABELS). */
  labels: {
    dcDanger: 'خطر: تيار مستمر',
    acDanger: 'خطر: 230 فولت',
    dcIsolator: 'عازل التيار المستمر',
    acBoard: 'لوحة التوزيع المتردد',
    earthBar: 'قضيب التأريض',
    fromPv: '↓ من الألواح الشمسية',
    toLoads: '↑ إلى الأحمال والشبكة',
    noShort: 'لا تقصِّر الأطراف',
    battery: 'بطارية ليثيوم 51.2 فولت',
    inverter: 'العاكس الهجين',
    eStop: 'إيقاف طارئ',
  },
  plate: {
    title: 'قبل العمل على اللوحة',
    steps: ['افصل عازل التيار المستمر.', 'افصل قاطع التيار المتردد.', 'افصل قاطع البطارية.', 'تحقّق من انعدام الجهد بجهاز القياس.', 'ارتدِ القفازين العازلين.'],
  },
  /** The wall inverter's small screen. */
  screen: { run: 'تشغيل', trip: 'فصل' },
  signs: {
    shock: { head: 'تحذير', body: 'خطر الصعق الكهربائي' },
    ppe: { head: 'إلزامي', body: 'ارتدِ القفازات العازلة والنظارات الواقية' },
    isolate: { head: 'قبل الصيانة', body: 'افصل مصدر التيار وتحقّق من انعدام الجهد' },
    exit: 'مخرج طوارئ',
    extinguisher: 'طفّاية حريق',
    firstAid: 'إسعافات أولية',
  },
  board: {
    title: 'مخطط المنظومة الهجينة',
    pv: 'الألواح',
    inverter: 'العاكس',
    battery: 'البطارية',
    load: 'الأحمال',
    grid: 'الشبكة',
    dc: 'تيار مستمر',
    ac: 'تيار متناوب',
    exchange: 'استيراد / تصدير',
  },
};
