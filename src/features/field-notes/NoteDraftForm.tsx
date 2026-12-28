/** @jsx jsx */
/** New-note draft presentation; draft state, reset timing and submission remain parent-owned. */
import { useWidgetLocale } from '../../i18n/WidgetLocale';
import { React, jsx } from 'jimu-core';
import { noteDraftDialogStyle, noteDraftTitleStyle, noteDraftSelectStyle, noteDraftTextStyle, noteDraftShareStyle, noteDraftActionsStyle, noteDraftCancelStyle, noteDraftSaveStyle } from '../../styles/fieldNotes';

export interface NoteDraftFormProps {
  sourceLabel?:string;detectionTitle?:string; detectionDestination?:'local'|'enterprise';
  categories: string[];
  translateDefaultCategories?: boolean;
  category: string;
  noteText: string;
  share: boolean;
  sharingEnabled?: boolean;
  setCategory: (value: string) => void;
  setNoteText: (value: string) => void;
  setShare: (value: boolean) => void;
  onSubmitNote: (category: string, note: string, share?: boolean) => void;
  onCancelPending: () => void;
}

/** Forward controlled values and actions without owning effects, persistence or network work. */
export const NoteDraftForm: React.FC<NoteDraftFormProps> = props => {
 const { t, locale, owned } = useWidgetLocale();

  const { categories, category, noteText, share, setCategory, setNoteText, setShare, onSubmitNote, onCancelPending } = props;
  return (
<div className="mx-draft" role="dialog" aria-label={t('uiNewFieldNote')} style={noteDraftDialogStyle}>
                    <div style={noteDraftTitleStyle}> {t('uiNewFieldNote')} </div>
                    {props.detectionTitle&&<div style={{fontSize:11,color:'var(--mly-theme-muted)',overflowWrap:'anywhere'}}>{props.detectionTitle}<small style={{display:'block'}}>{props.sourceLabel||owned(props.detectionDestination==='enterprise'?'Enterprise publication also keeps a local copy.':'Local detection note')}</small></div>}
                    <label>{t('uiCategory')}
                    <select autoFocus
                        value={category}
                        onChange={(e) => setCategory((e.target as HTMLSelectElement).value)}
                        style={noteDraftSelectStyle}
                    >
                        {categories.map(c => <option key={c} value={c}>{props.translateDefaultCategories ? owned(c) : c}</option>)}
                    </select></label>
                    <label>{t('uiDescriptionOptional')}
                    <textarea dir="auto"
                        value={noteText}
                        onChange={(e) => setNoteText((e.target as HTMLTextAreaElement).value)}
                        rows={3}
                        style={noteDraftTextStyle}
                    /></label>
                    {props.sharingEnabled && <label style={noteDraftShareStyle}><input type="checkbox" checked={share} onChange={event => setShare(event.target.checked)} /> {t('uiAlsoShareWithYourOrganization')} </label>}
                    <div className="mx-note-save" style={noteDraftActionsStyle}>
                        <button type="button" className="mly-text-action"
                            onClick={onCancelPending}
                            style={noteDraftCancelStyle}
                        > {t('uiCancel')} </button>
                        <button type="button" className="mly-text-action"
                            onClick={() => onSubmitNote(category, noteText, props.sharingEnabled && share)}
                            style={noteDraftSaveStyle}
                        > {t('uiSave')} </button>
                    </div>
                </div>
  );
};
