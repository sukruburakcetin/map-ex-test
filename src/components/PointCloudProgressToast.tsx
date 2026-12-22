/** @jsx jsx */
import { React, jsx } from 'jimu-core';
import { toastContainer, toastCancel, toastMessage } from '../styles/widgetLayout';

export function PointCloudProgressToast({ children, cancelLabel, onCancel }: {
  children: React.ReactNode;
  cancelLabel: string;
  onCancel: () => void;
}) {
  return <div className="mly-toast" style={{
    ...toastContainer, maxWidth: 'min(280px, calc(100% - 16px))',
    gap: 6, padding: '3px 5px 3px 8px', fontSize: 10, borderRadius: 8,
  }}>
    <div role="status" style={toastMessage}>{children}</div>
    <button type="button" onClick={onCancel} style={toastCancel}>{cancelLabel}</button>
  </div>;
}
