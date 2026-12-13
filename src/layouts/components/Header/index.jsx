import { Search, Bell, ChevronDown, LogOut } from "lucide-react";
import { useState } from "react";
import { useSelector } from "react-redux";
function Header({navItems, onLogout}) {
    const [userMenuOpen, setUserMenuOpen] = useState(false);
    const {activeTab} = useSelector(state=>state.tab)
    const {theme} = useSelector(state=>state.theme)
    const title = navItems.find(item => item.key === activeTab)?.label.toUpperCase() || '';
    const userName = "admin";
    const avatarUrl = null; // Replace with the actual avatar URL if available
  return (
    <header className={`flex items-center justify-between gap-4 px-8 py-5 ${theme === 'dark' ? 'bg-neutral-800' : 'bg-neutral-100'}`}>
      <h1 className={`text-2xl font-semibold tracking-tight ${theme === 'dark' ? 'text-white' : 'text-neutral-900'}`}>
        {title}
      </h1>

      <div className="flex flex-1 items-center justify-end gap-3">
        {/* Search */}
        <div className="relative w-full max-w-xs">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
          <input
            type="text"
            placeholder="Tìm kiếm..."
            className={`w-full rounded-full border py-2.5 pl-10 pr-4 text-sm outline-none transition-all duration-200 placeholder:text-neutral-400 focus:ring-4 ${theme === 'dark' ? 'border-neutral-600 bg-neutral-700 text-white focus:bg-neutral-700 focus:ring-neutral-600' : 'border-neutral-200 bg-neutral-50 text-neutral-700 focus:border-neutral-300 focus:bg-white focus:ring-neutral-100'}`}
          />
        </div>

        {/* Create button */}
        {/* <button className="flex items-center gap-1.5 whitespace-nowrap rounded-full bg-neutral-900 px-4 py-2.5 text-sm font-medium text-white transition-all duration-200 hover:bg-neutral-800 active:scale-95">
          <Plus className="h-4 w-4" />
          Tạo mới
        </button> */}

        {/* Notification */}
        <button className={`relative flex h-10 w-10 shrink-0 items-center justify-center rounded-full border transition-colors duration-200 ${theme === 'dark' ? 'border-neutral-600 text-neutral-300 hover:bg-neutral-700' : 'border-neutral-200 text-neutral-500 hover:bg-neutral-50'}`}>
          <Bell className="h-[18px] w-[18px]" />
          <span className="absolute right-2.5 top-2.5 h-1.5 w-1.5 rounded-full bg-red-500" />
        </button>

        {/* Chat */}
        {/* <button className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-neutral-200 text-neutral-500 transition-colors duration-200 hover:bg-neutral-50">
          <MessageCircle className="h-[18px] w-[18px]" />
        </button> */}

        {/* Avatar */}
        <div className="relative">
        <button type="button" aria-haspopup="menu" aria-expanded={userMenuOpen} onClick={() => setUserMenuOpen((open) => !open)} className={`flex items-center gap-2 rounded-full py-1 pl-1 pr-2 transition-colors duration-200 ${theme === 'dark' ? 'hover:bg-neutral-700' : 'hover:bg-neutral-100'}`}>
          {avatarUrl ? (
            <img
              src={avatarUrl}
              alt={userName}
              className="h-9 w-9 rounded-full object-cover"
            />
          ) : (
            <div className={`flex h-9 w-9 items-center justify-center rounded-full text-xs font-semibold ${theme === 'dark' ? 'bg-neutral-600 text-neutral-100' : 'bg-neutral-200 text-neutral-600'}`}>
              {userName.slice(0, 2).toUpperCase()}
            </div>
          )}
          <span className={`text-sm font-medium ${theme === 'dark' ? 'text-neutral-100' : 'text-neutral-700'}`}>{userName}</span>
          <ChevronDown className={`h-4 w-4 text-neutral-400 transition-transform ${userMenuOpen ? 'rotate-180' : ''}`} />
        </button>
        {userMenuOpen && <div role="menu" className={`absolute right-0 top-full z-50 mt-2 w-56 rounded-xl border p-2 shadow-xl ${theme === 'dark' ? 'border-neutral-700 bg-neutral-800' : 'border-neutral-200 bg-white'}`}>
          <div className={`border-b px-3 py-2 ${theme === 'dark' ? 'border-neutral-700' : 'border-neutral-100'}`}>
            <p className={`text-sm font-semibold ${theme === 'dark' ? 'text-white' : 'text-neutral-900'}`}>admin</p>
            <p className="mt-0.5 text-xs text-neutral-500">Quản trị viên</p>
          </div>
          <button type="button" role="menuitem" onClick={() => { setUserMenuOpen(false); onLogout?.(); }} className={`mt-1 flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-sm font-medium text-rose-600 transition-colors ${theme === 'dark' ? 'hover:bg-neutral-700' : 'hover:bg-rose-50'}`}>
            <LogOut className="h-4 w-4" /> Đăng xuất
          </button>
        </div>}
        </div>
      </div>
    </header>
  );
}

export default Header;
