import React, { useState, useCallback, useRef, createContext, useContext } from 'react';
import { FaExclamationTriangle } from 'react-icons/fa';

const ConfirmContext = createContext(null);

export function ConfirmProvider({ children }) {
    const [state, setState] = useState({ open: false });
    const resolverRef = useRef(null);

    const confirm = useCallback(({ title = 'Confirm', message, confirmLabel = 'Confirm', cancelLabel = 'Cancel', variant = 'danger' } = {}) => {
        return new Promise((resolve) => {
            resolverRef.current = resolve;
            setState({ open: true, title, message, confirmLabel, cancelLabel, variant });
        });
    }, []);

    const handleClose = (result) => {
        setState((s) => ({ ...s, open: false }));
        if (resolverRef.current) {
            resolverRef.current(result);
            resolverRef.current = null;
        }
    };

    const variantStyles = {
        danger: 'bg-red-600 hover:bg-red-700 focus:ring-red-500',
        warning: 'bg-yellow-600 hover:bg-yellow-700 focus:ring-yellow-500',
        info: 'bg-blue-600 hover:bg-blue-700 focus:ring-blue-500',
    };

    return (
        <ConfirmContext.Provider value={confirm}>
            {children}
            {state.open && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
                    {/* Backdrop */}
                    <div
                        className="absolute inset-0 bg-black/50 backdrop-blur-sm"
                        onClick={() => handleClose(false)}
                    />
                    {/* Dialog */}
                    <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden">
                        <div className="p-6">
                            <div className="flex items-start gap-4">
                                <div className={`flex-shrink-0 w-10 h-10 rounded-full flex items-center justify-center ${state.variant === 'danger' ? 'bg-red-100' : state.variant === 'warning' ? 'bg-yellow-100' : 'bg-blue-100'
                                    }`}>
                                    <FaExclamationTriangle className={`text-lg ${state.variant === 'danger' ? 'text-red-600' : state.variant === 'warning' ? 'text-yellow-600' : 'text-blue-600'
                                        }`} />
                                </div>
                                <div className="flex-1 min-w-0">
                                    <h3 className="text-lg font-semibold text-gray-900">{state.title}</h3>
                                    <p className="mt-2 text-sm text-gray-500">{state.message}</p>
                                </div>
                            </div>
                        </div>
                        <div className="flex items-center justify-end gap-3 px-6 py-4 bg-gray-50 border-t border-gray-100">
                            <button
                                onClick={() => handleClose(false)}
                                className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-gray-400 transition-colors"
                            >
                                {state.cancelLabel}
                            </button>
                            <button
                                onClick={() => handleClose(true)}
                                autoFocus
                                className={`px-4 py-2 text-sm font-medium text-white rounded-lg focus:outline-none focus:ring-2 focus:ring-offset-2 transition-colors ${variantStyles[state.variant] || variantStyles.danger}`}
                            >
                                {state.confirmLabel}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </ConfirmContext.Provider>
    );
}

/**
 * Hook that returns a promise-based confirm function.
 *
 * Usage:
 *   const confirm = useConfirm();
 *   const handleDelete = async () => {
 *     if (await confirm({ message: 'Are you sure?' })) { ... }
 *   };
 */
export function useConfirm() {
    const ctx = useContext(ConfirmContext);
    if (!ctx) throw new Error('useConfirm must be used within a ConfirmProvider');
    return ctx;
}
