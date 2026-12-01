import Navbar from '../components/Navbar';
import { CheckCircle2 } from 'lucide-react';

export default function DashboardPlaceholder() {
  return (
    <div className="min-h-screen bg-[#F4FAFC]">
      <Navbar />
      <main className="max-w-4xl mx-auto px-4 py-16">
        <div className="bg-white border border-[#A0E0EF] rounded-2xl shadow-sm p-10 text-center">
          <div className="w-12 h-12 rounded-full bg-[#A0E0EF]/40 text-[#005A9C] flex items-center justify-center mx-auto mb-4">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <h2 className="text-xl font-bold text-[#1B365D]">
            Theme & Auth Polish Complete
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            Oceanic palette applied. Ready to build Phase 2 (Study CRUD & Task Analysis Builder).
          </p>
        </div>
      </main>
    </div>
  );
}