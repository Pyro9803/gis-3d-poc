import type { Ticket } from '../types'

// Seed maintenance tickets for the operator console (Bắc Ninh site).
export const INITIAL_TICKETS: Ticket[] = [
  { id: 'T-1042', title: 'Hiệu chỉnh cảm biến rung Motor A01', zoneName: 'Khu sản xuất A', priority: 'high', status: 'open', assignee: 'Trần Minh', age: '2h' },
  { id: 'T-1039', title: 'Kiểm tra thông gió Khu sản xuất A', zoneName: 'Khu sản xuất A', priority: 'medium', status: 'in_progress', assignee: 'Lê Hoa', age: '5h' },
  { id: 'T-1036', title: 'Bảo trì định kỳ Máy ép C01', zoneName: 'Khu sản xuất C', priority: 'medium', status: 'open', assignee: 'Phạm Long', age: '1d' },
  { id: 'T-1031', title: 'Thay gioăng cửa nhà kho', zoneName: 'Nhà kho nguyên liệu', priority: 'low', status: 'open', assignee: 'Võ Nam', age: '2d' },
  { id: 'T-1024', title: 'Vệ sinh tủ điện vận hành OP01', zoneName: 'Tòa nhà vận hành', priority: 'low', status: 'resolved', assignee: 'Bùi Anh', age: '3d' },
]
