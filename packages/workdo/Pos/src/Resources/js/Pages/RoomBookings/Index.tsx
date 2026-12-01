import { Head, router, Link } from '@inertiajs/react';
import { useTranslation } from 'react-i18next';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Plus, Search, Home, Eye, Calendar, LogIn, LogOut, XCircle, Download, FileSpreadsheet } from 'lucide-react';
import { formatCurrency, formatDate } from '@/utils/helpers';
import { useFavicon } from '@/hooks/use-favicon';
import { BrandProvider } from '@/contexts/brand-context';
import AuthenticatedLayout from '@/layouts/authenticated-layout';
import LateCheckoutAlert from '../../components/LateCheckoutAlert';

interface Booking {
    id: number;
    booking_number: string;
    check_in_date: string;
    check_out_date: string;
    total_nights: number;
    total_amount: number;
    status: string;
    includes_breakfast: boolean;
    number_of_guests: number;
    room: {
        room_number: string;
        room_type: {
            name: string;
        };
    };
    customer: {
        name: string;
        email: string;
    } | null;
    warehouse: {
        name: string;
    };
    payment?: {
        amount_paid: number;
        payment_method: string;
    };
}

interface Warehouse {
    id: number;
    name: string;
}

interface IndexProps {
    bookings: {
        data: Booking[];
        current_page: number;
        last_page: number;
        total: number;
    };
    warehouses: Warehouse[];
    lateCheckouts: Array<{
        id: number;
        booking_number: string;
        check_out_date: string;
        days_late: number;
        customer?: { id: number; name: string };
        room?: { id: number; room_number: string };
        warehouse?: { id: number; name: string };
        status: string;
    }>;
    summary?: {
        total_bookings: number;
        total_revenue: number;
        total_paid: number;
        total_balance: number;
    };
    filters?: {
        search?: string;
        warehouse?: string;
        status?: string;
        payment_status?: string;
        payment_method?: string;
        date_from?: string;
        date_to?: string;
        date_range?: string;
    };
}

function IndexContent({ bookings, warehouses, lateCheckouts, summary, filters: serverFilters }: IndexProps) {
    const { t } = useTranslation();
    useFavicon();

    const [filters, setFilters] = useState({
        search:         serverFilters?.search          ?? '',
        warehouse:      serverFilters?.warehouse       ?? '',
        status:         serverFilters?.status          ?? '',
        payment_status: serverFilters?.payment_status  ?? '',
        payment_method: serverFilters?.payment_method  ?? '',
        date_range:     serverFilters?.date_range      ?? 'all',
        date_from:      serverFilters?.date_from       ?? '',
        date_to:        serverFilters?.date_to         ?? '',
    });

    const handleFilter = () => {
        router.get(route('room-bookings.index'), filters, { preserveState: true });
    };

    const handleReset = () => {
        const empty = { search: '', warehouse: '', status: '', payment_status: '', payment_method: '', date_range: 'all', date_from: '', date_to: '' };
        setFilters(empty);
        router.get(route('room-bookings.index'), {}, { preserveState: true });
    };

    const buildParams = () => {
        const params = new URLSearchParams();
        if (filters.search)                                     params.append('search',          filters.search);
        if (filters.warehouse)                                  params.append('warehouse',        filters.warehouse);
        if (filters.status)                                     params.append('status',           filters.status);
        if (filters.payment_status)                             params.append('payment_status',   filters.payment_status);
        if (filters.payment_method)                             params.append('payment_method',   filters.payment_method);
        if (filters.date_range && filters.date_range !== 'all') params.append('date_range',       filters.date_range);
        if (filters.date_from)                                  params.append('date_from',        filters.date_from);
        if (filters.date_to)                                    params.append('date_to',          filters.date_to);
        return params;
    };

    const handleCheckIn = (bookingId: number) => {
        if (confirm(t('Are you sure you want to check in this guest?'))) {
            router.post(route('room-bookings.check-in', bookingId));
        }
    };

    const handleCheckOut = (bookingId: number) => {
        if (confirm(t('Are you sure you want to check out this guest?'))) {
            router.post(route('room-bookings.check-out', bookingId));
        }
    };

    const handleCancel = (bookingId: number) => {
        if (confirm(t('Are you sure you want to cancel this booking?'))) {
            router.post(route('room-bookings.cancel', bookingId));
        }
    };

    const getStatusBadge = (status: string) => {
        const variants: any = {
            pending:     'secondary',
            confirmed:   'default',
            checked_in:  'default',
            checked_out: 'secondary',
            cancelled:   'destructive',
        };
        return variants[status] || 'default';
    };

    const getStatusLabel = (status: string) => {
        const labels: any = {
            pending:     'Pending',
            confirmed:   'Confirmed',
            checked_in:  'Checked In',
            checked_out: 'Checked Out',
            cancelled:   'Cancelled',
        };
        return labels[status] || status;
    };

    const getPaymentStatus = (booking: Booking) => {
        const paid    = booking.payment?.amount_paid ?? 0;
        const total   = booking.total_amount;
        if (paid >= total && paid > 0) return { label: 'Paid',    color: 'text-green-600' };
        if (paid > 0)                  return { label: 'Partial', color: 'text-orange-500' };
        return                                { label: 'Unpaid',  color: 'text-red-600' };
    };

    return (
        <>
            <Head title={t('Room Bookings')} />

            <div className="space-y-6">
                {lateCheckouts && lateCheckouts.length > 0 && (
                    <LateCheckoutAlert lateCheckouts={lateCheckouts} />
                )}

                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                    <div>
                        <h1 className="text-2xl font-bold text-gray-900">{t('Room Bookings')}</h1>
                        <p className="text-sm text-gray-500 mt-1">{t('Manage room reservations and bookings')}</p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                        {/* Excel Export */}
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={() => {
                                const params = buildParams();
                                window.open(route('room-bookings.export-excel') + '?' + params.toString(), '_blank');
                            }}
                        >
                            <FileSpreadsheet className="h-4 w-4 mr-2" />
                            {t('Export Excel')}
                        </Button>

                        {/* PDF Report */}
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={() => {
                                const params = buildParams();
                                params.append('download', 'pdf');
                                window.open(route('room-bookings.download-report') + '?' + params.toString(), '_blank');
                            }}
                        >
                            <Download className="h-4 w-4 mr-2" />
                            {t('Download Report')}
                        </Button>

                        <Link href={route('room-bookings.calendar')}>
                            <Button variant="outline">
                                <Calendar className="h-4 w-4 mr-2" />
                                {t('Calendar View')}
                            </Button>
                        </Link>
                        <Link href={route('pos.index')}>
                            <Button variant="outline">
                                <Home className="h-4 w-4 mr-2" />
                                {t('Back to POS')}
                            </Button>
                        </Link>
                        <Link href={route('room-bookings.create')}>
                            <Button>
                                <Plus className="h-4 w-4 mr-2" />
                                {t('New Booking')}
                            </Button>
                        </Link>
                    </div>
                </div>

                {/* Filter Bar */}
                <Card>
                    <CardContent className="pt-6">
                        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                            {/* Search */}
                            <div className="relative md:col-span-2">
                                <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                                <Input
                                    placeholder={t('Search bookings...')}
                                    value={filters.search}
                                    onChange={(e) => setFilters({ ...filters, search: e.target.value })}
                                    onKeyDown={(e) => e.key === 'Enter' && handleFilter()}
                                    className="pl-10"
                                />
                            </div>

                            {/* Warehouse */}
                            <Select
                                value={filters.warehouse || 'all'}
                                onValueChange={(v) => setFilters({ ...filters, warehouse: v === 'all' ? '' : v })}
                            >
                                <SelectTrigger>
                                    <SelectValue placeholder={t('All Warehouses')} />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">{t('All Warehouses')}</SelectItem>
                                    {warehouses.map((w) => (
                                        <SelectItem key={w.id} value={w.id.toString()}>{w.name}</SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>

                            {/* Booking Status */}
                            <Select
                                value={filters.status || 'all'}
                                onValueChange={(v) => setFilters({ ...filters, status: v === 'all' ? '' : v })}
                            >
                                <SelectTrigger>
                                    <SelectValue placeholder={t('All Statuses')} />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">{t('All Statuses')}</SelectItem>
                                    <SelectItem value="pending">{t('Pending')}</SelectItem>
                                    <SelectItem value="confirmed">{t('Confirmed')}</SelectItem>
                                    <SelectItem value="checked_in">{t('Checked In')}</SelectItem>
                                    <SelectItem value="checked_out">{t('Checked Out')}</SelectItem>
                                    <SelectItem value="cancelled">{t('Cancelled')}</SelectItem>
                                </SelectContent>
                            </Select>

                            {/* Payment Status */}
                            <Select
                                value={filters.payment_status || 'all'}
                                onValueChange={(v) => setFilters({ ...filters, payment_status: v === 'all' ? '' : v })}
                            >
                                <SelectTrigger>
                                    <SelectValue placeholder={t('Payment Status')} />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">{t('All Payment Statuses')}</SelectItem>
                                    <SelectItem value="paid">{t('Paid')}</SelectItem>
                                    <SelectItem value="partial">{t('Partial')}</SelectItem>
                                    <SelectItem value="unpaid">{t('Unpaid')}</SelectItem>
                                </SelectContent>
                            </Select>

                            {/* Payment Method */}
                            <Select
                                value={filters.payment_method || 'all'}
                                onValueChange={(v) => setFilters({ ...filters, payment_method: v === 'all' ? '' : v })}
                            >
                                <SelectTrigger>
                                    <SelectValue placeholder={t('Payment Method')} />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">{t('All Methods')}</SelectItem>
                                    <SelectItem value="cash">{t('Cash')}</SelectItem>
                                    <SelectItem value="card">{t('Card')}</SelectItem>
                                    <SelectItem value="credit">{t('Credit')}</SelectItem>
                                    <SelectItem value="bank_transfer">{t('Bank Transfer')}</SelectItem>
                                    <SelectItem value="bank">{t('Bank')}</SelectItem>
                                    <SelectItem value="mobile_money">{t('Mobile Money')}</SelectItem>
                                    <SelectItem value="mtn_momo">{t('MTN MoMo')}</SelectItem>
                                    <SelectItem value="check">{t('Check')}</SelectItem>
                                </SelectContent>
                            </Select>

                            {/* Quick Date Range */}
                            <Select
                                value={filters.date_range}
                                onValueChange={(v) => setFilters({ ...filters, date_range: v, date_from: '', date_to: '' })}
                            >
                                <SelectTrigger>
                                    <SelectValue placeholder={t('Quick Date Range')} />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">{t('All Time')}</SelectItem>
                                    <SelectItem value="today">{t('Today')}</SelectItem>
                                    <SelectItem value="week">{t('This Week')}</SelectItem>
                                    <SelectItem value="month">{t('This Month')}</SelectItem>
                                    <SelectItem value="year">{t('This Year')}</SelectItem>
                                </SelectContent>
                            </Select>

                            {/* Date From */}
                            <div>
                                <label className="text-xs text-gray-500 mb-1 block">{t('Check-In From')}</label>
                                <Input
                                    type="date"
                                    value={filters.date_from}
                                    onChange={(e) => setFilters({ ...filters, date_from: e.target.value, date_range: 'all' })}
                                />
                            </div>

                            {/* Date To */}
                            <div>
                                <label className="text-xs text-gray-500 mb-1 block">{t('Check-Out To')}</label>
                                <Input
                                    type="date"
                                    value={filters.date_to}
                                    onChange={(e) => setFilters({ ...filters, date_to: e.target.value, date_range: 'all' })}
                                />
                            </div>

                            {/* Actions */}
                            <div className="flex gap-2 items-end">
                                <Button onClick={handleFilter} className="flex-1">{t('Filter')}</Button>
                                <Button onClick={handleReset} variant="outline" className="flex-1">{t('Reset')}</Button>
                            </div>
                        </div>
                    </CardContent>
                </Card>

                {/* Summary Statistics */}
                {summary && (
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                        <Card>
                            <CardContent className="pt-6">
                                <div className="text-sm text-gray-500 mb-1">{t('Total Bookings')}</div>
                                <div className="text-2xl font-bold text-blue-600">{summary.total_bookings}</div>
                            </CardContent>
                        </Card>
                        <Card>
                            <CardContent className="pt-6">
                                <div className="text-sm text-gray-500 mb-1">{t('Total Revenue')}</div>
                                <div className="text-2xl font-bold text-green-600">{formatCurrency(summary.total_revenue)}</div>
                            </CardContent>
                        </Card>
                        <Card>
                            <CardContent className="pt-6">
                                <div className="text-sm text-gray-500 mb-1">{t('Total Collected')}</div>
                                <div className="text-2xl font-bold text-green-600">{formatCurrency(summary.total_paid)}</div>
                            </CardContent>
                        </Card>
                        <Card>
                            <CardContent className="pt-6">
                                <div className="text-sm text-gray-500 mb-1">{t('Outstanding Balance')}</div>
                                <div className="text-2xl font-bold text-orange-600">{formatCurrency(summary.total_balance)}</div>
                            </CardContent>
                        </Card>
                    </div>
                )}

                {/* Bookings Table */}
                <Card>
                    <CardHeader>
                        <CardTitle>{t('All Bookings')} ({bookings.total})</CardTitle>
                    </CardHeader>
                    <CardContent>
                        {bookings.data.length > 0 ? (
                            <div className="overflow-x-auto -mx-6 px-6">
                                <table className="min-w-full w-max">
                                    <thead className="bg-gray-50">
                                        <tr>
                                            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase whitespace-nowrap">{t('Booking #')}</th>
                                            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase whitespace-nowrap">{t('Customer')}</th>
                                            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase whitespace-nowrap">{t('Room')}</th>
                                            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase whitespace-nowrap">{t('Check-in')}</th>
                                            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase whitespace-nowrap">{t('Check-out')}</th>
                                            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase whitespace-nowrap">{t('Nights')}</th>
                                            <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase whitespace-nowrap">{t('Total')}</th>
                                            <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase whitespace-nowrap">{t('Paid')}</th>
                                            <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase whitespace-nowrap">{t('Balance')}</th>
                                            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase whitespace-nowrap">{t('Payment Method')}</th>
                                            <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase whitespace-nowrap">{t('Payment')}</th>
                                            <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase whitespace-nowrap">{t('Status')}</th>
                                            <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase whitespace-nowrap">{t('Actions')}</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-gray-200">
                                        {bookings.data.map((booking) => {
                                            const payStatus = getPaymentStatus(booking);
                                            const balance   = booking.total_amount - (booking.payment?.amount_paid ?? 0);
                                            return (
                                                <tr key={booking.id} className="hover:bg-gray-50">
                                                    <td className="px-4 py-3 whitespace-nowrap">
                                                        <span className="font-medium text-blue-600">{booking.booking_number}</span>
                                                    </td>
                                                    <td className="px-4 py-3 whitespace-nowrap">
                                                        <div className="font-medium">{booking.customer?.name || t('Walk-in')}</div>
                                                        {booking.customer?.email && (
                                                            <div className="text-sm text-gray-500">{booking.customer.email}</div>
                                                        )}
                                                    </td>
                                                    <td className="px-4 py-3 whitespace-nowrap">
                                                        <div className="font-medium">{t('Room')} {booking.room.room_number}</div>
                                                        <div className="text-sm text-gray-500">{booking.room.room_type.name}</div>
                                                        {booking.includes_breakfast && (
                                                            <div className="text-xs text-orange-600 font-medium mt-1">🍳 {t('Breakfast included')}</div>
                                                        )}
                                                    </td>
                                                    <td className="px-4 py-3 text-sm whitespace-nowrap">{formatDate(booking.check_in_date)}</td>
                                                    <td className="px-4 py-3 text-sm whitespace-nowrap">{formatDate(booking.check_out_date)}</td>
                                                    <td className="px-4 py-3 text-sm whitespace-nowrap">{booking.total_nights}</td>
                                                    <td className="px-4 py-3 text-right font-semibold whitespace-nowrap">{formatCurrency(booking.total_amount)}</td>
                                                    <td className="px-4 py-3 text-right whitespace-nowrap">
                                                        <span className="font-medium text-green-600">{formatCurrency(booking.payment?.amount_paid ?? 0)}</span>
                                                    </td>
                                                    <td className="px-4 py-3 text-right whitespace-nowrap">
                                                        {balance > 0
                                                            ? <span className="font-medium text-orange-600">{formatCurrency(balance)}</span>
                                                            : <span className="text-gray-400">-</span>
                                                        }
                                                    </td>
                                                    <td className="px-4 py-3 text-sm whitespace-nowrap">
                                                        {booking.payment?.payment_method
                                                            ? <span className="capitalize">{booking.payment.payment_method.replace(/_/g, ' ')}</span>
                                                            : <span className="text-gray-400">-</span>
                                                        }
                                                    </td>
                                                    <td className="px-4 py-3 text-center whitespace-nowrap">
                                                        <span className={`text-xs font-semibold ${payStatus.color}`}>{t(payStatus.label)}</span>
                                                    </td>
                                                    <td className="px-4 py-3 text-center whitespace-nowrap">
                                                        <Badge variant={getStatusBadge(booking.status)}>
                                                            {t(getStatusLabel(booking.status))}
                                                        </Badge>
                                                    </td>
                                                    <td className="px-4 py-3 text-right whitespace-nowrap">
                                                        <div className="flex items-center justify-end gap-2">
                                                            <Link href={route('room-bookings.show', booking.id)}>
                                                                <Button variant="ghost" size="sm" title={t('View Details')}>
                                                                    <Eye className="h-4 w-4" />
                                                                </Button>
                                                            </Link>
                                                            {booking.status === 'confirmed' && (
                                                                <Button variant="default" size="sm" onClick={() => handleCheckIn(booking.id)} title={t('Check In')}>
                                                                    <LogIn className="h-4 w-4 mr-1" />{t('Check In')}
                                                                </Button>
                                                            )}
                                                            {booking.status === 'checked_in' && (
                                                                <Button variant="default" size="sm" onClick={() => handleCheckOut(booking.id)} className="bg-green-600 hover:bg-green-700" title={t('Check Out')}>
                                                                    <LogOut className="h-4 w-4 mr-1" />{t('Check Out')}
                                                                </Button>
                                                            )}
                                                            {(booking.status === 'confirmed' || booking.status === 'checked_in') && (
                                                                <Button variant="destructive" size="sm" onClick={() => handleCancel(booking.id)} title={t('Cancel Booking')}>
                                                                    <XCircle className="h-4 w-4" />
                                                                </Button>
                                                            )}
                                                        </div>
                                                    </td>
                                                </tr>
                                            );
                                        })}
                                    </tbody>
                                </table>
                            </div>
                        ) : (
                            <div className="text-center py-12">
                                <div className="text-gray-400 mb-4">
                                    <Calendar className="mx-auto h-12 w-12" />
                                </div>
                                <h3 className="text-lg font-medium text-gray-900 mb-2">{t('No bookings found')}</h3>
                                <p className="text-gray-500 mb-4">{t('Start by creating your first booking')}</p>
                                <Link href={route('room-bookings.create')}>
                                    <Button>
                                        <Plus className="h-4 w-4 mr-2" />
                                        {t('New Booking')}
                                    </Button>
                                </Link>
                            </div>
                        )}
                    </CardContent>
                </Card>

                {bookings.last_page > 1 && (
                    <div className="flex justify-center gap-2">
                        {Array.from({ length: bookings.last_page }, (_, i) => i + 1).map((page) => (
                            <Button
                                key={page}
                                variant={page === bookings.current_page ? 'default' : 'outline'}
                                size="sm"
                                onClick={() => router.get(route('room-bookings.index', { page }))}
                            >
                                {page}
                            </Button>
                        ))}
                    </div>
                )}
            </div>
        </>
    );
}

export default function Index(props: IndexProps) {
    return (
        <BrandProvider>
            <AuthenticatedLayout>
                <IndexContent {...props} />
            </AuthenticatedLayout>
        </BrandProvider>
    );
}
