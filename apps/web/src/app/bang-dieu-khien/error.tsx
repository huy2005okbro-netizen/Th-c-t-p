'use client';
export default function DashboardError({reset}:{reset:()=>void}){return <section className="bang-loi" role="alert"><h1>Chưa tải được thông tin</h1><p>Dịch vụ tạm thời chưa sẵn sàng. Vui lòng thử lại.</p><button onClick={reset}>Thử lại</button></section>;}
