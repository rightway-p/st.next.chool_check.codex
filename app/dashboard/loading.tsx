export default function DashboardLoading() {
  return (
    <div className="grid min-h-screen place-items-center bg-slate-100/90">
      <div className="flex flex-col items-center gap-4 text-slate-700">
        <span className="h-12 w-12 animate-spin rounded-full border-4 border-indigo-200 border-t-indigo-500" />
        <p className="text-sm font-medium">관리자 데이터를 불러오고 있습니다...</p>
      </div>
    </div>
  );
}
