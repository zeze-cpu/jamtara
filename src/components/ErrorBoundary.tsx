import React from 'react';

interface ErrorBoundaryProps {
  children: React.ReactNode;
}

interface ErrorBoundaryState {
  error: Error | null;
}

/**
 * Menangkap galat render sehingga satu komponen yang gagal tidak membuat
 * seluruh aplikasi menjadi halaman kosong (audit P2).
 */
export class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { error: null };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { error };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error('[Jamtara UI Error]', error, info.componentStack);
  }

  private handleReload = () => {
    window.location.reload();
  };

  render() {
    if (!this.state.error) return this.props.children;

    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F8FAFC] px-4">
        <div role="alert" className="w-full max-w-lg rounded-2xl border border-red-200 bg-white p-8 text-center shadow-sm">
          <h1 className="font-serif-legal text-2xl font-semibold text-[#0F1F38]">
            Tampilan aplikasi mengalami gangguan
          </h1>
          <p className="mt-3 text-sm leading-6 text-slate-600">
            Terjadi kesalahan saat menampilkan halaman. Muat ulang aplikasi untuk mencoba kembali.
            Jika masalah berulang, silakan hubungi administrator sistem.
          </p>
          <pre className="mt-4 max-h-32 overflow-auto rounded-lg bg-slate-100 p-3 text-left text-[11px] text-slate-600">
            {this.state.error.message}
          </pre>
          <button
            type="button"
            onClick={this.handleReload}
            className="mt-5 rounded-xl bg-[#0F1F38] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#193055] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B48A3E] focus-visible:ring-offset-2"
          >
            Muat ulang aplikasi
          </button>
        </div>
      </div>
    );
  }
}
