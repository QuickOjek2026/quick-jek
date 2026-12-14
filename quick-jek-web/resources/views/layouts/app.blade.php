<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta name="csrf-token" content="{{ csrf_token() }}">
    <title>@yield('title', 'Quick Jek — Portal Web Admin & Super Admin')</title>
    <script src="https://cdn.tailwindcss.com"></script>
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Plus+Jakarta+Sans:wght@500;600;700;800&display=swap" rel="stylesheet">
    <script src="https://unpkg.com/lucide@latest"></script>
    <!-- Leaflet CSS & JS (Free CartoDB Voyager Basemap — Zero Watermark) -->
    <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
    <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>

    <script>
        tailwind.config = {
            theme: {
                extend: {
                    fontFamily: { sans: ['"Plus Jakarta Sans"', 'Inter', 'sans-serif'] },
                    colors: {
                        brand: {
                            blue: '#0057D9', brightBlue: '#0B63F6', darkBlue: '#081B3A',
                            lightBlue: '#EBF3FF', yellow: '#FFC700', brightYellow: '#FACC15',
                            dark: '#0F172A', red: '#EF4444',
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
        ::-webkit-scrollbar-thumb { background: #CBD5E1; border-radius: 9999px; }
        .leaflet-container { z-index: 10; font-family: 'Plus Jakarta Sans', sans-serif; }
    </style>
    @stack('styles')
</head>
<body class="bg-[#EEF2F6] text-[#0F172A] antialiased selection:bg-[#FFC700] selection:text-[#0F172A] min-h-screen flex flex-col">

    <header class="sticky top-0 z-50 bg-[#081B3A]/95 backdrop-blur-md text-white border-b border-blue-900/60 shadow-lg">
        <div class="max-w-7xl mx-auto px-3 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-2">
            <a href="{{ url('/') }}" class="flex items-center gap-2.5">
                <div class="w-9 h-9 rounded-xl bg-white flex items-center justify-center shadow-md overflow-hidden p-0.5">
                    <img src="{{ asset('images/quick-jek-logo.jpg') }}" alt="Quick Jek Logo" class="w-full h-full object-contain rounded-lg">
                </div>
                <div>
                    <div class="flex items-center gap-1.5">
                        <span class="font-extrabold text-base sm:text-lg tracking-tight text-white">Quick <span class="text-[#FFC700]">Jek</span></span>
                        <span class="text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#0057D9] text-[#FFC700] border border-blue-400/30">Production</span>
                    </div>
                    <p class="text-[11px] text-blue-200/80 hidden sm:block">Portal Operasional Admin & Super Admin</p>
                </div>
            </a>

            <nav class="flex items-center bg-white/10 p-1 rounded-2xl gap-1">
                @auth
                    @if(auth()->user()->role === 'superadmin')
                        <a href="{{ route('superadmin.dashboard') }}" class="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs sm:text-sm transition {{ request()->routeIs('superadmin.*') ? 'bg-[#FFC700] text-[#0F172A] font-extrabold' : 'text-blue-100 font-bold hover:text-white' }}">
                            <i data-lucide="crown" class="w-4 h-4"></i>
                            <span>Super Admin</span>
                        </a>
                    @endif
                    <a href="{{ route('admin.dashboard') }}" class="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs sm:text-sm transition {{ request()->routeIs('admin.*') ? 'bg-[#FFC700] text-[#0F172A] font-extrabold' : 'text-blue-100 font-bold hover:text-white' }}">
                        <i data-lucide="shield-check" class="w-4 h-4"></i>
                        <span>Operasional</span>
                    </a>
                    <span class="hidden md:inline text-xs text-blue-200 px-2 font-semibold">{{ auth()->user()->name }}</span>
                    <form action="{{ route('logout') }}" method="POST" class="inline">
                        @csrf
                        <button type="submit" class="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold text-red-200 hover:bg-red-500/20 hover:text-white transition">
                            <i data-lucide="log-out" class="w-3.5 h-3.5"></i>
                            <span>Keluar</span>
                        </button>
                    </form>
                @else
                    <a href="{{ route('login') }}" class="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs sm:text-sm bg-[#FFC700] text-[#0F172A] font-extrabold">
                        <i data-lucide="log-in" class="w-4 h-4"></i>
                        <span>Masuk Portal</span>
                    </a>
                @endauth
            </nav>
        </div>
    </header>

    <div id="toast-container" class="fixed bottom-5 right-5 z-[100] flex flex-col gap-2 pointer-events-none"></div>

    <main class="flex-1 flex flex-col">
        @yield('content')
    </main>

    <script>
        function showToast(message, type = 'success') {
            const container = document.getElementById('toast-container');
            const toast = document.createElement('div');
            const borderClass = type === 'success' ? 'border-[#FFC700]' : (type === 'warning' || type === 'error') ? 'border-red-500' : 'border-[#0B63F6]';
            const dotClass = type === 'success' ? 'bg-[#FFC700]' : (type === 'warning' || type === 'error') ? 'bg-red-500' : 'bg-[#0B63F6]';
            toast.className = `pointer-events-auto flex items-center gap-2.5 px-4 py-3 rounded-2xl bg-[#081B3A] text-white text-xs font-bold shadow-xl border-l-4 ${borderClass}`;
            toast.innerHTML = `<span class="w-2 h-2 rounded-full ${dotClass}"></span><span>${message}</span>`;
            container.appendChild(toast);
            setTimeout(() => { toast.remove(); }, 3500);
        }

        document.addEventListener('DOMContentLoaded', () => {
            lucide.createIcons();
            @if(session('success')) showToast(@json(session('success')), 'success'); @endif
            @if(session('warning')) showToast(@json(session('warning')), 'warning'); @endif
            @if(session('error')) showToast(@json(session('error')), 'error'); @endif
            @if(session('info')) showToast(@json(session('info')), 'info'); @endif
        });
    </script>
    @stack('scripts')
</body>
</html>
