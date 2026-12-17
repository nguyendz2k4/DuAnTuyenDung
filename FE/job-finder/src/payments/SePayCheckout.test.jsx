import React from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import SePayCheckout, { PaymentHistory } from './SePayCheckout';

const order = {
    transactionId: 42, status: 'pending', orderCode: 'TD123', amount: 12000, packageId: 3, packageName: 'Pro',
    secondsRemaining: 90,
    payment: { account: '012345', bank: 'VietinBank', holder: 'TEST', memo: 'SEVQR TD123', qrUrl: '/test-qr' },
};

async function mount(loadOrder) {
    const props = { orderId: 42, onChange: jest.fn(), onClose: jest.fn(), onRenew: jest.fn(), cancelOrder: jest.fn(), loadOrder };
    await act(async () => { render(<SePayCheckout {...props} />); });
    return props;
}

beforeEach(() => { jest.useFakeTimers(); });
afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
});

test('a pending order can be reopened and its remaining time comes from the server', async () => {
    const onOpen = jest.fn();
    render(<PaymentHistory history={[order]} onOpen={onOpen} />);
    fireEvent.click(screen.getByText(/Xem VietQR/));
    expect(onOpen).toHaveBeenCalledWith(42);
    await mount(jest.fn().mockResolvedValue(order));
    expect(screen.getByText('01:30')).toBeInTheDocument();
    expect(screen.getByText('SEVQR TD123')).toBeInTheDocument();
    expect(screen.getByAltText(/VietQR/)).toHaveAttribute('src', '/test-qr');
    await act(async () => { jest.advanceTimersByTime(1000); });
    expect(screen.getByText('01:29')).toBeInTheDocument();
});

test('reporting a transfer hides the QR, only the server can mark it paid', async () => {
    const load = jest.fn().mockResolvedValueOnce(order).mockResolvedValue({ ...order, status: 'completed', payment: null });
    const props = await mount(load);
    fireEvent.click(screen.getByText('Tôi đã chuyển khoản'));
    expect(screen.queryByAltText(/VietQR/)).toBeNull();
    expect(props.onChange).not.toHaveBeenCalled();
    await act(async () => { jest.advanceTimersByTime(4000); });
    expect(screen.getByText('Đã kích hoạt')).toBeInTheDocument();
    expect(props.onChange).toHaveBeenCalledTimes(1);
    await act(async () => { jest.advanceTimersByTime(8000); });
    expect(load).toHaveBeenCalledTimes(2);
});

test('expires locally, waits for reconciliation during an outage, then shows manual review', async () => {
    await mount(jest.fn().mockResolvedValueOnce({ ...order, secondsRemaining: 1 })
        .mockRejectedValueOnce(new Error('offline')).mockResolvedValue({ ...order, status: 'review', payment: null }));
    await act(async () => { jest.advanceTimersByTime(1000); });
    expect(screen.queryByAltText(/VietQR/)).toBeNull();
    expect(screen.getByText(/Đang đối soát/)).toBeInTheDocument();
    await act(async () => { jest.advanceTimersByTime(3000); });
    expect(screen.getByRole('alert')).toHaveTextContent(/không chuyển lần nữa/);
    await act(async () => { jest.advanceTimersByTime(4000); });
    expect(screen.getByText('Chờ admin kiểm tra')).toBeInTheDocument();
});

test('expired order offers a new checkout without reusing the old QR', async () => {
    const props = await mount(jest.fn().mockResolvedValue({ ...order, status: 'expired' }));
    expect(screen.queryByAltText(/VietQR/)).toBeNull();
    fireEvent.click(screen.getByText(/Chọn lại gói/));
    expect(props.onRenew).toHaveBeenCalledWith(3);
});

test('cancel requires confirmation and uses the current order id', async () => {
    jest.spyOn(window, 'confirm').mockReturnValueOnce(false).mockReturnValueOnce(true);
    const props = await mount(jest.fn().mockResolvedValue(order));
    fireEvent.click(screen.getByText('Hủy đơn'));
    expect(props.cancelOrder).not.toHaveBeenCalled();
    await act(async () => { fireEvent.click(screen.getByText('Hủy đơn')); });
    expect(props.cancelOrder).toHaveBeenCalledWith(42);
    expect(props.onClose).toHaveBeenCalled();
});
