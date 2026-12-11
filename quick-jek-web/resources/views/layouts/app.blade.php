<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta name="csrf-token" content="{{ csrf_token() }}">
    <title>@yield('title', 'Quick Jek — Portal Web Admin & Super Admin')</title>
    <!-- Tailwind CSS -->
    <script src="https://cdn.tailwindcss.com"></script>
    <!-- Google Fonts: Plus Jakarta Sans & Inter -->
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Plus+Jakarta+Sans:wght@500;600;700;800&display=swap" rel="stylesheet">
    <!-- Lucide Icons -->
    <script src="https://unpkg.com/lucide@latest"></script>

    <script>
        tailwind.config = {
            theme: {
                extend: {
                    fontFamily: {
                        sans: ['"Plus Jakarta Sans"', 'Inter', 'sans-serif'],
                    },
                    colors: {
                        brand: {
                            blue: '#0057D9',
                            brightBlue: '#0B63F6',
                            darkBlue: '#081B3A',
                            lightBlue: '#EBF3FF',
                            yellow: '#FFC700',
                            brightYellow: '#FACC15',
                            lightYellow: '#FEF9C3',
                            dark: '#0F172A',
                            orange: '#F97316',
                            red: '#EF4444',
                        }
                    },
                    boxShadow: {
                        'soft': '0 4px 20px -2px rgba(8, 27, 58, 0.07)',
                        'card': '0 2px 12px rgba(8, 27, 58, 0.05)',
                    }
                }
            }
        }
    </script>

    <style>
        ::-webkit-scrollbar { width: 5px; height: 5px; }
        ::-webkit-scrollbar-track { background: transparent; }
        ::-webkit-scrollbar-thumb { background: #CBD5E1; border-radius: 9999px; }
        ::-webkit-scrollbar-thumb:hover { background: #94A3B8; }

        @keyframes scanLine {
            0%, 100% { top: 12%; }
            50% { top: 82%; }
        }
        .animate-scan-line { animation: scanLine 1.6s ease-in-out infinite; }

        @keyframes fadeIn {
            from { opacity: 0; transform: translateY(6px); }
            to { opacity: 1; transform: translateY(0); }
        }
        .animate-fade-in { animation: fadeIn 0.25s ease-out forwards; }
    </style>
    @stack('styles')
</head>
<body class="bg-[#EEF2F6] text-[#0F172A] antialiased selection:bg-[#FFC700] selection:text-[#0F172A] min-h-screen flex flex-col">

    <!-- ==================== STICKY TOP NAVIGATION BAR ==================== -->
    <header class="sticky top-0 z-50 bg-[#081B3A]/95 backdrop-blur-md text-white border-b border-blue-900/60 shadow-lg">
        <div class="max-w-7xl mx-auto px-3 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-2">
            <!-- Brand Identity -->
            <a href="{{ route('login') }}" class="flex items-center gap-2.5">
                <div class="w-9 h-9 rounded-xl bg-white flex items-center justify-center shadow-md shadow-[#FFC700]/25 overflow-hidden p-0.5">
                    <img src="{{ asset('images/quick-jek-logo.jpg') }}" alt="Quick Jek Logo" class="w-full h-full object-contain rounded-lg">
                </div>
                <div>
                    <div class="flex items-center gap-1.5">
                        <span class="font-extrabold text-base sm:text-lg tracking-tight text-white">Quick <span class="text-[#FFC700]">Jek</span></span>
                        <span class="text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#0057D9] text-[#FFC700] border border-blue-400/30">Web Portal</span>
                    </div>
                    <p class="text-[11px] text-blue-200/80 hidden sm:block">Admin Operasional & Super Admin • 3 Layanan Inti</p>
                </div>
            </a>

            <!-- Portal Switcher Pills -->
            <nav class="flex items-center bg-white/10 p-1 rounded-2xl overflow-x-auto max-w-full gap-1">
                <a href="{{ route('login') }}" class="flex items-center gap-1.5 px-3 sm:px-3.5 py-1.5 rounded-xl text-xs sm:text-sm transition-all whitespace-nowrap {{ request()->routeIs('login') ? 'bg-[#FFC700] text-[#0F172A] font-extrabold shadow-sm' : 'text-blue-100 font-bold hover:text-white' }}">
                    <i data-lucide="log-in" class="w-4 h-4"></i>
                    <span>Login / Daftar</span>
                </a>
                <div class="h-4 w-[1px] bg-white/15 mx-0.5"></div>
                <a href="{{ route('switch.role', 'admin') }}" class="flex items-center gap-1.5 px-3 sm:px-3.5 py-1.5 rounded-xl text-xs sm:text-sm transition-all whitespace-nowrap {{ request()->routeIs('admin.*') ? 'bg-[#FFC700] text-[#0F172A] font-extrabold shadow-sm' : 'text-blue-100 font-bold hover:text-white' }}">
                    <i data-lucide="shield-check" class="w-4 h-4"></i>
                    <span>Admin</span>
                </a>
                <a href="{{ route('switch.role', 'superadmin') }}" class="flex items-center gap-1.5 px-3 sm:px-3.5 py-1.5 rounded-xl text-xs sm:text-sm transition-all whitespace-nowrap {{ request()->routeIs('superadmin.*') ? 'bg-[#FFC700] text-[#0F172A] font-extrabold shadow-sm' : 'text-blue-100 font-bold hover:text-white' }}">
                    <i data-lucide="crown" class="w-4 h-4"></i>
                    <span>Super Admin</span>
                </a>
                @auth
                    <form action="{{ route('logout') }}" method="POST" class="inline">
                        @csrf
                        <button type="submit" class="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold text-red-200 hover:bg-red-500/20 hover:text-white transition whitespace-nowrap">
                            <i data-lucide="log-out" class="w-3.5 h-3.5"></i>
                            <span class="hidden sm:inline">Keluar</span>
                        </button>
                    </form>
                @endauth
            </nav>
        </div>
    </header>

    <!-- Global Toast Notification -->
    <div id="toast-container" class="fixed bottom-5 right-5 z-[100] flex flex-col gap-2 pointer-events-none"></div>

    <!-- Main Content -->
    <main class="flex-1 flex flex-col">
        @yield('content')
    </main>

    <script>
        function showToast(message, type = 'success') {
            const container = document.getElementById('toast-container');
            const toast = document.createElement('div');
            const borderClass = type === 'success' ? 'border-[#FFC700]' : (type === 'warning' || type === 'error') ? 'border-red-500' : 'border-[#0B63F6]';
            const dotClass = type === 'success' ? 'bg-[#FFC700]' : (type === 'warning' || type === 'error') ? 'bg-red-500' : 'bg-[#0B63F6]';

            toast.className = `pointer-events-auto flex items-center gap-2.5 px-4 py-3 rounded-2xl bg-[#081B3A] text-white text-xs font-bold shadow-xl border-l-4 ${borderClass} animate-fade-in`;
            toast.innerHTML = `<span class="w-2 h-2 rounded-full ${dotClass}"></span><span>${message}</span>`;
            container.appendChild(toast);

            setTimeout(() => {
                toast.style.opacity = '0';
                toast.style.transition = 'opacity 0.25s ease';
                setTimeout(() => toast.remove(), 250);
            }, 3500);
        }

        document.addEventListener('DOMContentLoaded', () => {
            lucide.createIcons();
            @if(session('success'))
                showToast(@json(session('success')), 'success');
            @endif
            @if(session('warning'))
                showToast(@json(session('warning')), 'warning');
            @endif
            @if(session('error'))
                showToast(@json(session('error')), 'error');
            @endif
            @if(session('info'))
                showToast(@json(session('info')), 'info');
            @endif
        });
    </script>
    @stack('scripts')
</body>
</html>
