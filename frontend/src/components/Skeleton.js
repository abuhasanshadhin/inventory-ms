import React from 'react';

// Reusable shimmer animation block
function Shimmer({ className = '' }) {
    return (
        <div className={`animate-pulse bg-gray-200 rounded ${className}`} />
    );
}

// Table skeleton with configurable rows
export function TableSkeleton({ rows = 5, cols = 6 }) {
    return (
        <div className="table-container">
            <div className="overflow-x-auto">
                <table className="min-w-full">
                    <thead className="table-header">
                        <tr>
                            {Array.from({ length: cols }).map((_, i) => (
                                <th key={i} className="px-5 py-3">
                                    <Shimmer className="h-3 w-16 rounded" />
                                </th>
                            ))}
                        </tr>
                    </thead>
                    <tbody>
                        {Array.from({ length: rows }).map((_, row) => (
                            <tr key={row} className="table-row">
                                {Array.from({ length: cols }).map((_, col) => (
                                    <td key={col} className="px-5 py-3.5">
                                        <Shimmer className={`h-4 ${col === 0 ? 'w-32' : col === cols - 1 ? 'w-16' : 'w-20'}`} />
                                    </td>
                                ))}
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
}

// Card skeleton for stat cards
export function CardSkeleton({ count = 4 }) {
    return (
        <div className={`grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-${count} gap-4`}>
            {Array.from({ length: count }).map((_, i) => (
                <div key={i} className="stat-card">
                    <div className="flex items-start justify-between">
                        <div>
                            <Shimmer className="h-3 w-20 mb-2" />
                            <Shimmer className="h-7 w-16" />
                        </div>
                        <Shimmer className="w-10 h-10 rounded-lg" />
                    </div>
                </div>
            ))}
        </div>
    );
}

// Grid skeleton for card-based layouts
export function GridSkeleton({ count = 6, cols = 3 }) {
    return (
        <div className={`grid grid-cols-1 md:grid-cols-2 lg:grid-cols-${cols} gap-3`}>
            {Array.from({ length: count }).map((_, i) => (
                <div key={i} className="card-interactive">
                    <div className="flex items-center gap-3">
                        <Shimmer className="w-10 h-10 rounded-lg" />
                        <div className="flex-1">
                            <Shimmer className="h-4 w-28 mb-1.5" />
                            <Shimmer className="h-3 w-20" />
                        </div>
                    </div>
                </div>
            ))}
        </div>
    );
}

export default Shimmer;
