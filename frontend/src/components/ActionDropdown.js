import React, { useState, useRef, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { FaEllipsisV } from 'react-icons/fa';

function ActionDropdown({ actions, align = 'right' }) {
    const [open, setOpen] = useState(false);
    const [pos, setPos] = useState({ top: 0, left: 0 });
    const menuRef = useRef(null);
    const btnRef = useRef(null);

    const updatePos = useCallback(() => {
        if (!btnRef.current) return;
        const rect = btnRef.current.getBoundingClientRect();
        const menuWidth = 176;
        setPos({
            top: rect.bottom + 4,
            left: align === 'left' ? rect.left : rect.right - menuWidth
        });
    }, [align]);

    useEffect(() => {
        if (!open) return;
        updatePos();
        const handler = (e) => {
            if (menuRef.current && !menuRef.current.contains(e.target) &&
                btnRef.current && !btnRef.current.contains(e.target)) {
                setOpen(false);
            }
        };
        document.addEventListener('mousedown', handler);
        window.addEventListener('scroll', updatePos, true);
        window.addEventListener('resize', updatePos);
        return () => {
            document.removeEventListener('mousedown', handler);
            window.removeEventListener('scroll', updatePos, true);
            window.removeEventListener('resize', updatePos);
        };
    }, [open, updatePos]);

    const menu = open && createPortal(
        <div
            ref={menuRef}
            className="fixed z-[9999] w-44 bg-white rounded-xl shadow-lg border border-gray-100 py-1.5"
            style={{ top: pos.top, left: pos.left }}
            onMouseDown={(e) => e.stopPropagation()}
        >
            {actions.filter(a => !a.hidden).map((action, i) => {
                if (action.divider) {
                    return <div key={i} className="my-1 border-t border-gray-100" />;
                }
                return (
                    <button
                        key={i}
                        onClick={() => { setOpen(false); action.onClick(); }}
                        disabled={action.disabled}
                        className={`w-full flex items-center gap-2.5 px-3 py-2 text-sm transition-colors disabled:opacity-50 ${action.danger
                                ? 'text-red-600 hover:bg-red-50'
                                : 'text-gray-700 hover:bg-gray-50'
                            }`}
                    >
                        <span className={`text-sm ${action.danger ? 'text-red-400' : 'text-gray-400'}`}>
                            {action.icon}
                        </span>
                        {action.label}
                    </button>
                );
            })}
        </div>,
        document.body
    );

    return (
        <div className="inline-flex items-center justify-center">
            <button
                ref={btnRef}
                onClick={(e) => { e.stopPropagation(); setOpen(!open); }}
                className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition"
                title="Actions"
            >
                <FaEllipsisV />
            </button>
            {menu}
        </div>
    );
}

export default ActionDropdown;
