/** @jsx jsx */
/** Local note-list presentation. Persistence, server actions and clear-confirmation lifetime remain parent-owned. */
import { OwnedMessage } from '../../i18n/WidgetLocale';
import { useWidgetLocale } from '../../i18n/WidgetLocale';
import { LinkedDetectionNoteText } from '../detections/LinkedDetectionPreview';
import type { DetectionPreviewLoader } from '../detections/detectionPreview';
import { React, jsx } from 'jimu-core';
import { NotesSearchControls } from './NotesSearchControls';
import { filterNotes } from './noteSearch';
import { sortNotes, type NoteSort } from './noteSort';
import { FIELD_NOTE_STATUSES } from '../../components/types';
import type { FieldNote } from '../../components/types';
import { noteListToolbarStyle, noteListToolbarActionsStyle, noteListImportStyle, noteListFileInputStyle, noteListExportStyle, noteListEmptyStyle, noteListCategoryStyle, noteListDeleteStyle, noteListShareStyle, getNoteStatusBadgeStyle, noteListResolutionStyle, noteListErrorStyle, noteListTextStyle } from '../../styles/fieldNotes';
import { noteListActionStyle } from '../../styles/fieldNotes';
import { notesSourceHintStyle, enterprisePanelStyle, enterpriseContentStyle, enterpriseRowsStyle, enterpriseRowStyle, enterpriseActionsStyle, notesRowHeadingStyle, notesRowHeaderContentStyle, notesWorkflowStatusStyle, notesRowMetaStyle, notesRowButtonsStyle, notesAttachmentHintStyle } from '../../styles/enterpriseNotes';

export interface LocalNotesListProps {onLoadDetectionPreview?:DetectionPreviewLoader;onLoadDetectionAttachment?:(note:FieldNote,id:string,signal:AbortSignal)=>Promise<string>;
  currentImageId?: string | null;
  notes: FieldNote[];
  fileInputRef: { current: HTMLInputElement | null };
  isConfirmingClear: boolean;
  setIsConfirmingClear: (value: boolean) => void;
  sharingEnabled?: boolean;
  editorBusy?: boolean;
  attachmentsBusy?: boolean;
  onShareNote?: (id: string) => void;
  onEditNote?: (id: string) => void;
  onEditSharedNote?: (note: FieldNote) => void;
  onAttachments?: (note: FieldNote) => void;
  onDeleteNote: (id: string) => void;
  onClearAll: () => void;
  onExport: () => void;
  onImportFile: (file: File) => void;
  onOpenLinkedImage?: (note: FieldNote) => void;
  onFocusNote: (note: FieldNote) => void;
}

/** Render newest-first local copies and forward actions; clearing never deletes Enterprise records. */
export const LocalNotesList: React.FC<LocalNotesListProps> = props => {
 const { t, owned, formatLocale:locale } = useWidgetLocale();

  const { notes, fileInputRef, isConfirmingClear, setIsConfirmingClear, onDeleteNote, onClearAll, onExport, onImportFile, onFocusNote } = props;
  const [pendingDelete, setPendingDelete] = React.useState<string | null>(null);
  const deleteTrigger = React.useRef<HTMLButtonElement | null>(null);
  const cancelDelete = () => {
    setPendingDelete(null);
    deleteTrigger.current?.focus({preventScroll:true});
  };
  const [query, setQuery] = React.useState('');
  const [sort, setSort] = React.useState<NoteSort>('date-desc');
  const [imageOnly,setImageOnly] = React.useState(false);
  const image = imageOnly ? props.currentImageId : null;
  const filtered = !!image || !!query.trim();
  const scopedNotes = React.useMemo(() => image ? notes.filter(note => note.imageId === image) : notes, [notes,image]);
  const visibleNotes = React.useMemo(() => sortNotes(filterNotes(scopedNotes, query, locale, {
    open: t('uiStatusOpen'), in_progress: t('uiStatusProgress'), completed: t('uiStatusCompleted'), dismissed: t('uiStatusDismissed'),
  }), sort, locale, note => ({ name: note.title?.trim() || note.category, date: note.createdAt, status: note.status })), [scopedNotes, query, locale, t, sort]);
  React.useEffect(() => {
    if (pendingDelete && (props.editorBusy || isConfirmingClear ||
        !visibleNotes.some(note => note.id === pendingDelete && note.sharedStatus !== 'saving'))) setPendingDelete(null);
  }, [pendingDelete, visibleNotes, props.editorBusy, isConfirmingClear]);
  return (
<div role="tabpanel" aria-label={t('uiLocalNotes')} className="mly-notes-scroll" tabIndex={0} style={enterprisePanelStyle}>
                    <div style={enterpriseContentStyle}>
                    {/* Tools and cards share one viewport so every local copy remains reachable. */}
                    <div className="mly-notes-toolbar" style={noteListToolbarStyle}>
                        <span>{notes.length > 0 ? <OwnedMessage source={notes.length === 1 ? "{count} local note" : "{count} local notes"} values={{count:notes.length}}/> : t('uiNoLocalNotes')}</span>
                        <div style={noteListToolbarActionsStyle}>
                            {/* Import Button */}
                            <button className="mly-text-action"
                                onClick={() => fileInputRef.current?.click()}
                                style={noteListImportStyle}
                                    > {t('uiImport')} </button>
                            <input
                                ref={fileInputRef}
                                type="file"
                                accept=".json,.geojson,application/json,application/geo+json"
                                style={noteListFileInputStyle}
                                onChange={(e) => {
                                    const target = e.target as HTMLInputElement;
                                    const file = target.files?.[0];
                                    if (file) onImportFile(file);
                                    target.value = ""; // Reset input so same file can be reselected
                                }}
                            />
                            {/* Export Button */}
                            <button className="mly-text-action"
                                onClick={onExport}
                                style={noteListExportStyle}
                                > {t('uiExport')} </button>
                            {notes.length > 0 && !filtered && (
                                <button className="mly-text-action"
                                    onClick={() => {
                                        if (notes.some(note => note.sharedStatus === "saving")) return;
                                        if (isConfirmingClear) {
                                            onClearAll();
                                            setIsConfirmingClear(false);
                                        } else {
                                            setIsConfirmingClear(true);
                                            // Reset back to "Clear All" after 3 seconds if not confirmed
                                            setTimeout(() => setIsConfirmingClear(false), 3000);
                                        }
                                    }}
                                    disabled={notes.some(note => note.sharedStatus === "saving")}
                                    title={isConfirmingClear ? t('uiClickAgainToConfirmRemovalOfLocalCopies') : t('uiClearLocalNotesSharedNotesRemainInThe')}
                                    style={{
                                        fontSize: "10px",
                                        padding: "3px 8px",
                                        borderRadius: "5px",
                                        border: isConfirmingClear ? "1px solid #ff4444" : "1px solid rgba(255, 75, 75, 0.35)",
                                        background: isConfirmingClear ? "#ff4444" : "rgba(255, 50, 50, 0.15)",
                                        color: isConfirmingClear ? "#ffffff" : "#ff8888",
                                        fontWeight: isConfirmingClear ? 700 : 400,
                                        cursor: "pointer",
                                        transition: "all 0.2s ease"
                                    }}
                                >
                                    {isConfirmingClear ? t('uiConfirmClearLocal') : t('uiClearLocal')}
                                </button>
                            )}
                        </div>
                    </div>

                    {props.currentImageId && notes.length > 0 && <div className="mx-note-scope" role="group" aria-label={t('uiLocalNotes')}>
                      {[false,true].map(current=><button className="mly-text-action mly-compact-action" key={String(current)} type="button" aria-pressed={imageOnly===current}
                        onClick={()=>{setIsConfirmingClear(false);setImageOnly(current)}}>
                        {t(current ? 'currentImage' : 'all')}
                      </button>)}
                    </div>}
                    <NotesSearchControls sort={sort} onSort={setSort} query={query} onChange={value=>{setIsConfirmingClear(false);setQuery(value)}} shown={visibleNotes.length} total={notes.length} />
                    {filtered && notes.length > 0 && visibleNotes.length === 0 && <div style={noteListEmptyStyle}>
                      <span role="status">{t('notesSearchEmpty')}</span>
                      <div className="mx-note-actions" style={{...notesRowButtonsStyle,justifyContent:'center',marginTop:6}}>
                        {!!query.trim() && <button type="button" className="mly-text-action" style={noteListActionStyle}
                          onClick={event=>{
                            event.currentTarget.closest('[role="tabpanel"]')?.querySelector<HTMLInputElement>('input[type="search"]')?.focus();
                            setQuery('');
                          }}>{t('notesClearSearch')}</button>}
                        {!!image && <button type="button" className="mly-text-action" style={noteListActionStyle}
                          onClick={event=>{
                            event.currentTarget.closest('[role="tabpanel"]')?.querySelector<HTMLButtonElement>('.mx-note-scope button')?.focus();
                            setImageOnly(false);
                          }}>{t('all')}</button>}
                      </div>
                    </div>}
                    {!filtered && isConfirmingClear && <div role="status" style={notesSourceHintStyle}> {t('uiLocalRecordsWillBeRemovedEnterpriseNotesWill')} </div>}
                    <div style={enterpriseRowsStyle}>
                        {notes.length === 0 && (
                            <div style={noteListEmptyStyle}>
                                 {t('uiYouCanGetStartedByImportingAGeojson')} </div>
                        )}
                        {visibleNotes.map(n => (
                            <div
                                key={n.id}
                                style={{ ...enterpriseRowStyle, borderLeft: `3px solid ${n.source === 'manual' ? '#f5a623' : '#35AF6D'}` }}
                            >
                                <div style={notesRowHeadingStyle}>
                                    <div style={notesRowHeaderContentStyle}>
                                      <span style={noteListCategoryStyle}>{n.title?.trim() || n.category}</span>
                                      <span style={notesRowMetaStyle}>{new Date(n.createdAt).toLocaleString(locale)}</span>
                                <span style={{ fontSize: 10, color: n.sharedStatus === "failed" ? "#ffb8a6" : "#9ed9df" }}>{n.sharedStatus === "saving" ? t('uiSavingToOrganization') : n.sharedStatus === "shared" ? t('uiSharedLocalCopy') : n.sharedStatus === "failed" ? t('uiShareFailedLocalDraftPreserved') : t('uiLocalDraft')}
                                  {props.sharingEnabled && n.sharedStatus !== "shared" && <button className="mly-text-action" type="button" disabled={n.sharedStatus === "saving"} onClick={event => { event.stopPropagation(); props.onShareNote?.(n.id); }} title={n.sharedStatus === "failed" ? t('uiRetrySavingThisLocalDraftToYourOrganization') : t('uiSaveThisLocalNoteToYourOrganizationS')} style={noteListShareStyle}>{n.sharedStatus === "failed" ? t('uiRetrySharing') : t('uiShare')}</button>}
                                </span>
                                    </div>
                                    <button type="button" aria-label={n.sharedStatus === "shared" ? t('uiRemoveLocalCopyEnterpriseNoteRemains') : t('uiDeleteLocalNote')}
                                        disabled={!!props.editorBusy || n.sharedStatus === "saving"}
                                        aria-expanded={pendingDelete===n.id}
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          setIsConfirmingClear(false);
                                          deleteTrigger.current=e.currentTarget;
                                          setPendingDelete(n.id);
                                        }}
                                        style={noteListDeleteStyle}
                                        title={n.sharedStatus === "shared" ? t('uiRemoveLocalCopyEnterpriseNoteRemains') : t('uiDeleteLocalNote')}
                                    ><svg aria-hidden="true" focusable="false" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7M14 10v7" /></svg></button>
                                </div>
                                {pendingDelete===n.id && !props.editorBusy && n.sharedStatus!=="saving" &&
                                  <div role="group" aria-label={n.title?.trim() || n.category}
                                    onKeyDown={e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();cancelDelete();}}}
                                    style={{display:'flex',flexWrap:'wrap',gap:6,justifyContent:'flex-end'}}>
                                    <button type="button" autoFocus className="mly-text-action" style={noteListActionStyle}
                                      onClick={cancelDelete}>{t('uiCancel')}</button>
                                    <button type="button" className="mly-text-action"
                                      style={{...noteListActionStyle,borderColor:'#d65a58',whiteSpace:'normal',height:'auto'}}
                                      onClick={()=>{setPendingDelete(null);onDeleteNote(n.id);}}>
                                      {t(n.sharedStatus==="shared" ? 'uiRemoveLocalCopyEnterpriseNoteRemains' : 'uiDeleteLocalNote')}
                                    </button>
                                  </div>}
                                <div style={enterpriseActionsStyle}>
                                  <div style={notesWorkflowStatusStyle}><span>{t('uiStatus')}:</span><span style={getNoteStatusBadgeStyle(n.status)}>{t(n.status==='in_progress'?'uiStatusProgress':n.status==='completed'?'uiStatusCompleted':n.status==='dismissed'?'uiStatusDismissed':'uiStatusOpen')}</span></div>
                                  <div className="mx-note-actions" style={notesRowButtonsStyle}>
                                  <button className="mly-text-action" type="button" style={noteListActionStyle} disabled={!Number.isFinite(n.lon) || !Number.isFinite(n.lat)} onClick={() => onFocusNote(n)}> {t('uiShowOnMap')} </button>
                                  {n.imageId&&props.onOpenLinkedImage&&<button className="mly-text-action" type="button" style={noteListActionStyle} onClick={()=>props.onOpenLinkedImage?.(n)}>{owned('Open linked image')}</button>}
                                  <button className="mly-text-action" type="button" disabled={n.sharedStatus === "saving" || !!props.editorBusy} onClick={event => { event.stopPropagation(); props.onEditNote?.(n.id); }} style={{ ...noteListActionStyle, opacity: n.sharedStatus === "saving" || props.editorBusy ? 0.45 : 1 }}> {t('uiEditLocal')} </button>
                                  {props.sharingEnabled && n.sharedStatus === "shared" && <button className="mly-text-action" type="button" disabled={!!props.editorBusy} onClick={event => { event.stopPropagation(); props.onEditSharedNote?.(n); }} style={{ ...noteListActionStyle, opacity: props.editorBusy ? 0.45 : 1 }}> {t('uiUpdateShared')} </button>}
                                  {props.sharingEnabled && n.sharedStatus === "shared" && <button className="mly-text-action" type="button" disabled={!!props.attachmentsBusy} style={{ ...noteListActionStyle, opacity: props.attachmentsBusy ? 0.45 : 1 }} onClick={event => { event.stopPropagation(); props.onAttachments?.(n); }}> {t('uiAttachments')} </button>}
                                  </div>
                                </div>
                                {n.sharedStatus !== "shared" && props.sharingEnabled && <div style={notesAttachmentHintStyle}> {t('uiShareFirstToAttachFiles')} </div>}
                                {n.note && <div style={noteListTextStyle}><LinkedDetectionNoteText value={n.note} loadAttachment={props.onLoadDetectionAttachment?(id,signal)=>props.onLoadDetectionAttachment!(n,id,signal):undefined} load={props.onLoadDetectionPreview}/></div>}
                                {n.resolutionNote && <div style={noteListResolutionStyle}> {t('uiResolution')} {n.resolutionNote}</div>}
                                {n.sharedError && <div style={noteListErrorStyle}>{<OwnedMessage source={String(n.sharedError ?? "")}/>}</div>}


                            </div>
                        ))}
                    </div>
                    </div>
                    </div>
  );
};
