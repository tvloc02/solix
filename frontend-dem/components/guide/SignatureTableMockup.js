import React, { useState } from 'react'
import {
    Search,
    Edit3,
    Save,
    CreditCard,
    CheckSquare,
    ExternalLink,
    Maximize2,
    ZoomIn,
    Info,
    ArrowDownRight,
    ArrowUpRight
} from 'lucide-react'

export default function SignatureTableMockup({ onOpenLightbox }) {
    const [searchValue, setSearchValue] = useState('minh')
    const [saved, setSaved] = useState(false)
    const [photo1Uploaded, setPhoto1Uploaded] = useState(true)
    const [photo2Uploaded, setPhoto2Uploaded] = useState(true)

    const handleSave = () => {
        setSaved(true)
        setTimeout(() => setSaved(false), 2500)
    }

    return (
        <div className="my-6 rounded-2xl border-2 border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-xl overflow-hidden">
            {/* Header thanh tiêu đề cửa sổ mô phỏng */}
            <div className="bg-slate-100 dark:bg-slate-800 px-4 py-3 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between">
                <div className="flex items-center space-x-2">
                    <span className="w-3 h-3 rounded-full bg-red-400 inline-block"></span>
                    <span className="w-3 h-3 rounded-full bg-amber-400 inline-block"></span>
                    <span className="w-3 h-3 rounded-full bg-emerald-400 inline-block"></span>
                    <span className="ml-2 text-xs font-semibold text-slate-600 dark:text-slate-300">
                        Minh họa giao diện: Cấu hình → Thông tin ký (Theo chuẩn eDoc / DEM)
                    </span>
                </div>
                {onOpenLightbox && (
                    <button
                        onClick={onOpenLightbox}
                        className="text-xs flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-white dark:bg-slate-700 text-blue-600 dark:text-blue-400 border border-slate-200 dark:border-slate-600 hover:bg-blue-50 font-medium transition-colors"
                        title="Xem ảnh lớn toàn màn hình"
                    >
                        <ZoomIn className="w-3.5 h-3.5" />
                        <span>Phóng to giao diện</span>
                    </button>
                )}
            </div>

            {/* Màn hình mô phỏng giao diện hệ thống */}
            <div className="p-4 sm:p-6 bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-slate-200 text-sm overflow-x-auto">
                {/* Breadcrumb & Năm học */}
                <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
                    <div className="flex items-center space-x-1">
                        <span>Trang chủ</span>
                        <span>›</span>
                        <span className="px-2 py-0.5 rounded border border-red-500 bg-red-50 text-red-700 font-semibold relative">
                            Cấu hình › Thông tin ký
                            <span className="absolute -top-3.5 -right-2 bg-red-600 text-white text-[9px] px-1 rounded-full font-bold">
                                Vị trí Menu
                            </span>
                        </span>
                    </div>
                    <div className="flex items-center space-x-2">
                        <span className="font-medium text-slate-700 dark:text-slate-300">Năm học:</span>
                        <span className="px-2 py-0.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 font-semibold">
                            2024 - 2025
                        </span>
                    </div>
                </div>

                {/* Tiêu đề & Nút hành động */}
                <div className="flex flex-wrap items-center justify-between gap-3 pt-3 pb-4">
                    <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                        Thông tin ký
                    </h3>
                    <div className="flex items-center space-x-2">
                        <button
                            type="button"
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-white dark:bg-slate-800 border border-blue-400 text-blue-600 dark:text-blue-400 shadow-sm"
                        >
                            <CreditCard className="w-3.5 h-3.5 text-blue-600" />
                            <span>Điền tài khoản MySign</span>
                        </button>

                        {/* Nút LƯU có chỉ dẫn màu đỏ như ảnh 4 */}
                        <div className="relative">
                            <button
                                type="button"
                                onClick={handleSave}
                                className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white shadow-md transition-all active:scale-95"
                            >
                                <Save className="w-3.5 h-3.5" />
                                <span>{saved ? 'Đã lưu ✓' : 'Lưu'}</span>
                            </button>

                            {/* Chú thích đỏ cho bước 4 */}
                            <div className="hidden sm:flex flex-col items-center absolute -top-10 -right-2 pointer-events-none whitespace-nowrap animate-bounce">
                                <span className="text-[11px] font-bold text-red-600 bg-white dark:bg-slate-800 px-2 py-0.5 rounded border border-red-300 shadow-sm">
                                    4. Click vào đây để "Lưu" ảnh vào DEM
                                </span>
                                <span className="text-red-600 text-base leading-none">↓</span>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Bảng thông tin ký điện tử (Exact match with Ảnh 4) */}
                <div className="border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800 shadow-sm overflow-x-auto">
                    <table className="w-full text-left border-collapse min-w-[860px]">
                        <thead>
                            <tr className="bg-slate-100/90 dark:bg-slate-700/60 text-xs font-bold text-slate-700 dark:text-slate-300 border-b border-slate-200 dark:border-slate-700">
                                <th className="p-3 w-10 text-center">
                                    <input type="checkbox" className="rounded border-slate-300 text-blue-600" />
                                </th>
                                <th className="p-3 w-12 text-center">STT</th>
                                <th className="p-3 min-w-[200px]">
                                    <div className="mb-1.5">Họ và tên</div>
                                    {/* Ô tìm kiếm có khung đỏ chỉ dẫn Bước 1 */}
                                    <div className="relative">
                                        <input
                                            type="text"
                                            value={searchValue}
                                            onChange={(e) => setSearchValue(e.target.value)}
                                            placeholder="Tìm kiếm..."
                                            className="w-full pl-7 pr-4 py-1 text-xs rounded border-2 border-red-500 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-medium focus:outline-none focus:ring-1 focus:ring-red-500"
                                        />
                                        <Search className="w-3.5 h-3.5 absolute left-2 top-2 text-slate-400 pointer-events-none" />
                                        {/* Chú thích Bước 1 */}
                                        <div className="absolute -bottom-5 left-0 text-[10px] font-bold text-red-600 whitespace-nowrap">
                                            1. Tìm người cần gán ảnh
                                        </div>
                                    </div>
                                </th>
                                <th className="p-3 min-w-[150px] text-center">
                                    <div>Ảnh chữ ký</div>
                                    <div className="text-[11px] font-normal text-slate-500 dark:text-slate-400">không có họ và tên</div>
                                </th>
                                <th className="p-3 min-w-[160px] text-center">
                                    <div>Ảnh chữ ký</div>
                                    <div className="text-[11px] font-normal text-slate-500 dark:text-slate-400">có họ và tên / cùng con dấu</div>
                                </th>
                                <th className="p-3 min-w-[130px]">Phương thức ký CA</th>
                                <th className="p-3 min-w-[120px]">Serial USB Token</th>
                                <th className="p-3 min-w-[120px]">Sđt Sim CA</th>
                                <th className="p-3 min-w-[120px]">Viettel MySign</th>
                            </tr>
                        </thead>
                        <tbody>
                            <tr className="border-b border-slate-200 dark:border-slate-700 hover:bg-blue-50/40 dark:hover:bg-slate-750 transition-colors">
                                <td className="p-3 text-center">
                                    <input type="checkbox" defaultChecked className="rounded border-slate-300 text-blue-600" />
                                </td>
                                <td className="p-3 text-center font-semibold text-slate-600 dark:text-slate-400">1</td>
                                <td className="p-3">
                                    <div className="font-bold text-slate-900 dark:text-white">Nguyễn Ngọc Minh</div>
                                    <div className="text-xs text-slate-500 dark:text-slate-400">02/03/1999 • Phòng CNTT</div>
                                </td>

                                {/* Cột Ảnh số 1 - có chú thích đỏ Bước 2 */}
                                <td className="p-3 text-center">
                                    <div className="flex flex-col items-center">
                                        <div className="relative w-20 h-14 rounded-lg border-2 border-dashed border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-900 flex items-center justify-center p-1 group">
                                            <span className="font-serif italic text-blue-900 dark:text-sky-300 text-lg select-none font-bold">
                                                Minh
                                            </span>
                                            {/* Nút bút chỉnh sửa */}
                                            <button
                                                type="button"
                                                onClick={() => setPhoto1Uploaded(!photo1Uploaded)}
                                                className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-red-600 text-white flex items-center justify-center shadow-md hover:scale-110 transition-transform"
                                                title="Cập nhật ảnh số 1"
                                            >
                                                <Edit3 className="w-2.5 h-2.5" />
                                            </button>
                                        </div>
                                        <button
                                            type="button"
                                            onClick={() => setPhoto1Uploaded(!photo1Uploaded)}
                                            className="mt-1 px-2 py-0.5 rounded text-[11px] font-semibold bg-slate-200 dark:bg-slate-700 hover:bg-blue-600 hover:text-white text-slate-700 dark:text-slate-300 transition-colors"
                                        >
                                            Cập nhật
                                        </button>
                                        {/* Chú thích đỏ Bước 2 */}
                                        <div className="mt-1 text-[10px] font-bold text-red-600 text-center leading-tight">
                                            2. Click vào đây để tải ảnh số 1 lên DEM
                                        </div>
                                    </div>
                                </td>

                                {/* Cột Ảnh số 2 - có chú thích đỏ Bước 3 */}
                                <td className="p-3 text-center">
                                    <div className="flex flex-col items-center">
                                        <div className="relative w-24 h-14 rounded-lg border-2 border-dashed border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-900 flex items-center justify-center p-1 group">
                                            <div className="text-center">
                                                <span className="font-serif italic text-blue-900 dark:text-sky-300 text-base font-bold block leading-none">
                                                    Minh
                                                </span>
                                                <span className="text-[8px] text-red-600 uppercase font-bold tracking-tighter block mt-0.5">
                                                    ĐÃ KÝ DUYỆT
                                                </span>
                                            </div>
                                            {/* Nút bút chỉnh sửa */}
                                            <button
                                                type="button"
                                                onClick={() => setPhoto2Uploaded(!photo2Uploaded)}
                                                className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-red-600 text-white flex items-center justify-center shadow-md hover:scale-110 transition-transform"
                                                title="Cập nhật ảnh số 2"
                                            >
                                                <Edit3 className="w-2.5 h-2.5" />
                                            </button>
                                        </div>
                                        <button
                                            type="button"
                                            onClick={() => setPhoto2Uploaded(!photo2Uploaded)}
                                            className="mt-1 px-2 py-0.5 rounded text-[11px] font-semibold bg-slate-200 dark:bg-slate-700 hover:bg-blue-600 hover:text-white text-slate-700 dark:text-slate-300 transition-colors"
                                        >
                                            Cập nhật
                                        </button>
                                        {/* Chú thích đỏ Bước 3 */}
                                        <div className="mt-1 text-[10px] font-bold text-red-600 text-center leading-tight">
                                            3. Click vào đây để tải ảnh số 2 lên DEM
                                        </div>
                                    </div>
                                </td>

                                {/* Cột Phương thức CA */}
                                <td className="p-3">
                                    <select className="w-full text-xs py-1 px-2 rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200">
                                        <option>Viettel MySign</option>
                                        <option>VNPT SmartCA</option>
                                        <option>USB Token</option>
                                    </select>
                                </td>

                                {/* Cột Serial USB */}
                                <td className="p-3">
                                    <input
                                        type="text"
                                        placeholder="Nhập Serial Usb Token"
                                        className="w-full text-xs py-1 px-2 rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200"
                                    />
                                </td>

                                {/* Cột Sim CA */}
                                <td className="p-3">
                                    <input
                                        type="text"
                                        placeholder="Nhập Sđt Sim CA"
                                        className="w-full text-xs py-1 px-2 rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200"
                                    />
                                </td>

                                {/* Cột MySign Account */}
                                <td className="p-3">
                                    <input
                                        type="text"
                                        defaultValue="02408200..."
                                        className="w-full text-xs py-1 px-2 rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 font-mono"
                                    />
                                </td>
                            </tr>
                        </tbody>
                    </table>
                </div>

                {/* Footer chú giải */}
                <div className="mt-4 p-3 rounded-xl bg-blue-50 dark:bg-slate-800/80 border border-blue-200 dark:border-slate-700 flex items-start gap-2 text-xs text-blue-900 dark:text-blue-200">
                    <Info className="w-4 h-4 text-blue-600 dark:text-blue-400 flex-shrink-0 mt-0.5" />
                    <div>
                        <span className="font-bold">Ghi chú quan trọng:</span> Sau khi tải ảnh chữ ký số 1 và ảnh số 2, bắt buộc phải nhấn nút <span className="font-bold text-red-600 underline">"Lưu"</span> ở góc trên bên phải để hệ thống lưu vào CSDL.
                    </div>
                </div>
            </div>
        </div>
    )
}
