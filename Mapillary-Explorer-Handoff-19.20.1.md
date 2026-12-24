# Mapillary Explorer • 19.20.1 handoff

## Resume here

Start by verifying the new 3D point-cloud hover ring in ArcGIS Experience Builder 1.22. The installer was delivered, but Burak has not confirmed installation or live behavior. Ask for the result before assuming it shipped.

The working copy was based on Git commit `4054a43` with **uncommitted changes** through 19.20.1. Check Git status and the actual widget files first. A fresh checkout may lack the recent changes. Preserve local edits and untracked tests. If the new account lacks the working tree, obtain the current widget source and tests, excluding secrets and backups. See `Mapillary-Explorer-Handoff-19.17.4.md` for earlier history.

## Recent work

- **19.18–19.19.3** addressed fullscreen startup with an empty minimap, expanded-mode auto-hide, smaller minimap controls, themed navigation, minimap performance and blue route continuity during playback. Combined capture details with location information and aligned the image utility group with the compass.
- **19.20** addressed missing photo highlights during 3D cloud hover. Resolve hits using confirmed SDK IDs and filtered point indices. Recheck after pending edits only while the pointer still owns the request. Avoid redundant viewer redraws.
- **19.20.1** adds a lazy, reusable 11 px amber ring with a transparent center and dark outline. It uses the existing scene hit and cloud elevation. Cyan click selection stays independent. No additional hit tests for the ring, polling or network requests.

## Install and verify

Run from the Windows `client/your-extensions/widgets/mapillary-explorer` directory on the matching 19.20 source. If the check reports a different revision, compare files and rebase the installer. Never bypass the guard.

```bash
node scene-hover-19-20-1.cjs --check
node scene-hover-19-20-1.cjs
```

Keep `.scene-hover-19-20-1-backup.json.gz`. Undo with `node scene-hover-19-20-1.cjs --undo`.

1. After rebuilding, open a 3D cloud. Hover several visible points. Check that the amber ring is centered and the corresponding photo marker follows when in frame.
2. Click one point, hover another, then leave the map. Cyan should persist. Amber should disappear on leave and over the selected point.
3. Pan, filter or reload the cloud, switch 3D to 2D and back, then close the cloud. Check for stale rings, duplicate layers, flicker or console errors.
4. If anything fails, inspect `src/features/navigation/mapHoverDispatch.ts` for hit ownership, `src/features/point-cloud/PointCloudMapLayer.ts` for IDs and cleanup, and `src/runtime/widget.tsx` for the ArcGIS graphic, elevation and selection. Check `PointCloudViewerRenderer.ts` for photo-only issues.

## Evidence and next decision

384 targeted automated tests passed. After a final SDK binding adjustment, 17 point-cloud map-layer tests passed again. Installer checks covered Windows and Unix line endings, repeat installation, edit protection and exact undo. Live appearance and frame cost remain unverified.

If the live checks pass, record the result and reconcile the working tree before the next feature. Burak prioritizes smooth exploration, consistent themes, small reversible Node installers with --check and --undo, and measurable improvements. Keep changes focused and preserve 2D behavior.
