"use client"
import React, {useState} from 'react';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import Button from '@mui/material/Button';
import TextField from '@mui/material/TextField';
import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import DialogActions from '@mui/material/DialogActions';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import HighlightOffIcon from '@mui/icons-material/HighlightOff';
import {useRouter} from "next/navigation";
import {useSnackbar} from "notistack";
import {service_api} from "@/app/service";
import {NEXT_API_ENDPOINTS} from "@/app/urls";
import {handleError} from "@/app/utils";
import {GOV} from "@/components/theme/govColors";

/**
 * Yoxlama paneli (sənədin detal səhifəsinin aşağısı). Yoxlamanı sənədi yaradan şəxs aparır:
 *  - İmtina  -> səbəb yazılır, sənəd dərhal imtina olunur (ləğv edilir)
 *  - Redaktə -> sənəd redaktə olunur, orada "Təsdiqə göndər" düyməsi çıxır (editHref verilməyibsə gizlənir)
 *  - Uğurlu  -> sənəd bu sənəd növü üzrə təsdiq hüququ olan şəxsə göndərilir
 * Yalnız doc.can_review === true olduqda görünür (sənəd 'yoxlamada' + baxan yaradan şəxsdir).
 */
export default function OperatorReviewBar({doc, onUpdated, editHref}) {
    const router = useRouter();
    const {enqueueSnackbar} = useSnackbar();
    const [busy, setBusy] = useState(false);
    const [rejectOpen, setRejectOpen] = useState(false);
    const [reason, setReason] = useState('');

    if (!doc?.can_review) return null;

    const decide = async (decision, comment = '') => {
        setBusy(true);
        try {
            const res = await service_api.post(NEXT_API_ENDPOINTS.LICENSES.PERMIT_OPERATOR_REVIEW(doc.id), {decision, comment});
            enqueueSnackbar(
                decision === 'ugurlu' ? 'Yoxlama uğurlu oldu - sənəd təsdiqə göndərildi.' : 'Sənəd imtina edildi.',
                {variant: decision === 'ugurlu' ? 'success' : 'info'}
            );
            setRejectOpen(false);
            setReason('');
            onUpdated?.(res.data);
        } catch (e) {
            enqueueSnackbar(e?.response?.data?.detail || handleError(e), {variant: 'error', autoHideDuration: 6000});
        } finally {
            setBusy(false);
        }
    };

    return (
        <Box sx={{backgroundColor: '#fff', border: `1px solid ${GOV.cardBorder}`, borderRadius: 2, p: 3, mb: 3}}>
            <Typography sx={{fontSize: 14, fontWeight: 800, color: GOV.textPrimary, mb: 0.5}}>Yoxlama</Typography>
            <Typography sx={{fontSize: 13, color: GOV.textMuted, mb: 2}}>
                Məlumatları yoxlayın. Uğurlu olduqda sənəd təsdiq hüququ olan şəxsə, təsdiqdən sonra isə imza səlahiyyətli şəxsə
                göndəriləcək; imzalandıqdan sonra lisenziya aktiv olur və dəyişdirilə bilməz.
            </Typography>
            <Box sx={{display: 'flex', gap: 1.5, flexWrap: 'wrap', justifyContent: 'flex-end'}}>
                <Button
                    variant="outlined" color="error" startIcon={<HighlightOffIcon/>} disabled={busy}
                    onClick={() => setRejectOpen(true)} sx={{textTransform: 'none', fontWeight: 700}}
                >
                    İmtina
                </Button>
                {editHref && doc.can_edit && (
                    <Button
                        variant="outlined" startIcon={<EditOutlinedIcon/>} disabled={busy}
                        onClick={() => router.push(editHref)}
                        sx={{textTransform: 'none', fontWeight: 700, color: GOV.navy, borderColor: GOV.navy}}
                    >
                        Redaktə
                    </Button>
                )}
                <Button
                    variant="contained" startIcon={<CheckCircleOutlineIcon/>} disabled={busy}
                    onClick={() => decide('ugurlu')}
                    sx={{backgroundColor: '#1E7A3C', textTransform: 'none', fontWeight: 700, '&:hover': {backgroundColor: '#17632f'}}}
                >
                    {busy ? 'Göndərilir...' : 'Uğurlu'}
                </Button>
            </Box>

            <Dialog open={rejectOpen} onClose={() => !busy && setRejectOpen(false)} fullWidth maxWidth="sm">
                <DialogTitle sx={{fontWeight: 800}}>İmtina</DialogTitle>
                <DialogContent>
                    <Typography sx={{fontSize: 13, color: GOV.textMuted, mb: 2}}>
                        {doc.number} nömrəli sənəd dərhal imtina olunacaq. İmtina səbəbini yazın.
                    </Typography>
                    <TextField
                        autoFocus fullWidth multiline minRows={3} size="small" label="İmtina səbəbi *"
                        value={reason} onChange={(e) => setReason(e.target.value)}
                    />
                </DialogContent>
                <DialogActions sx={{px: 3, pb: 2}}>
                    <Button onClick={() => setRejectOpen(false)} disabled={busy} sx={{textTransform: 'none'}}>Ləğv et</Button>
                    <Button
                        variant="contained" color="error" disabled={busy || !reason.trim()}
                        onClick={() => decide('imtina', reason.trim())}
                        sx={{textTransform: 'none', fontWeight: 700}}
                    >
                        İmtina et
                    </Button>
                </DialogActions>
            </Dialog>
        </Box>
    );
}
