import Workshop from './scene/Workshop';

export default function App() {
  return (
    <div className="relative h-full">
      <Workshop />
      <header className="pointer-events-none absolute inset-x-0 top-0 bg-gradient-to-b from-black/75 to-transparent px-4 py-3">
        <h1 className="text-lg font-semibold">ورشة SolarMind: التشغيل الآمن</h1>
        <p className="text-sm text-slate-300">اتبع المهمة على اليمين. المدرّب الذكي بالخطوة الجاية.</p>
      </header>
      <p className="pointer-events-none absolute bottom-3 start-4 rounded bg-black/50 px-2 py-1 text-xs text-slate-200">
        اسحب للتدوير · عجلة الفأرة للتقريب · زر الفأرة الأيمن للتحريك
      </p>
    </div>
  );
}
