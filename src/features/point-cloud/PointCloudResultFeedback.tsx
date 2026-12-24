/** @jsx jsx */
import { OwnedMessage, OwnedNumber } from '../../i18n/WidgetLocale';
import { React, jsx } from 'jimu-core';
import * as Icons from '../../components/Icons';
import type { PointCloudResult } from '../../utils/pointCloudUtils';
type Toast = (content: React.ReactNode, duration?: number, owner?: 'point-cloud-progress') => void;

/** Detailed acquisition diagnostics stay in the cloud summary. */
export function showPointCloudLoadedFeedback(showToast: Toast, result: PointCloudResult, initialPoints: readonly unknown[], length: number, width: number, areaLabel?: string): void {
    if (areaLabel) {
      showToast(<span className="mly-cloud-counts">
        <Icons.Check size={14} color="#37d582" /> {areaLabel}
        <span className="mly-cloud-total"> · <OwnedNumber value={result.points.length}/> <OwnedMessage source={"pts total"}/></span>
      </span>, 3000);
      return;
    }
    showToast(
      <span style={{ display: "flex", alignItems: "center", gap: "6px" }}>
        <Icons.Check size={14} color="#37d582" />
        <span>
          <b><OwnedMessage source={"Point cloud loaded:"}/></b>
          <span className="mly-cloud-counts">
            <OwnedNumber value={initialPoints.length}/> <OwnedMessage source={"pts visible at"}/> {length}m × {width}m
            <span className="mly-cloud-total"> · <OwnedNumber value={result.points.length}/> <OwnedMessage source={"pts total"}/></span>
          </span>
        </span>
      </span>,
      3000,
    );
}

/** Present only progress already accepted by acquisition's current-request guards.
 * Keep the progress owner and 15000 ms duration so completion can retire late progress.
 */
export function showPointCloudProgressFeedback(showToast: Toast, status: string, automatic: boolean): void {
    const loadingPrefix = automatic ? "Auto-loading next segment" : "Downloading 3D Point Cloud";
    showToast(
      <span style={{ display: "flex", alignItems: "center", gap: "5px" }}>
        <span
          aria-hidden="true"
          style={{
            flex: "0 0 8px",
            height: "8px",
            border: "2px solid rgba(255,255,255,0.3)",
            borderTopColor: "#fff",
            borderRadius: "50%",
            animation: "spin 1s linear infinite",
          }}
        />
        <span style={{ minWidth: 0 }}>
          <b style={{ display: "block" }}><OwnedMessage source={loadingPrefix} /></b>
          <span style={{ opacity: 0.8 }}><OwnedMessage source={status} /></span>
        </span>
      </span>,
      15000,
      "point-cloud-progress",
    );
}
