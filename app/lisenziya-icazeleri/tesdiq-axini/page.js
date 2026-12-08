"use client"
import React, {useEffect, useState} from 'react';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import Link from '@mui/material/Link';
import CircularProgress from '@mui/material/CircularProgress';
import Switch from '@mui/material/Switch';
import Chip from '@mui/material/Chip';
import Select from '@mui/material/Select';
import MenuItem from '@mui/material/MenuItem';
import FormControl from '@mui/material/FormControl';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import {useRouter} from "next/navigation";
import {useSnackbar} from "notistack";
import {service_api} from "@/app/service";
import {NEXT_API_ENDPOINTS} from "@/app/urls";
import {handleError} from "@/app/utils";
import {APP_ROUTES} from "@/components/constants";
import {GOV} from "@/components/theme/govColors";
import AppShell from "@/components/atoms/AppShell";

/* 3 mərhələli təsdiq:
   1. Yoxlama  - operator (ad göstərilmir)
   2. Təsdiq   - sənəd növü üzrə təsdiq hüququ olan istifadəçilər (İstifadəçilər -> Təsdiq hüququ)
   3. İmzalama - imza hüququ olan MSN istifadəçiləri (rəhbərlik)
   Hər sənəd növü üçün ayrıca tənzimlənir. */

const switchSx = {
    '& .MuiSwitch-switchBase.Mui-checked': {color: GOV.navy},
    '& .MuiSwitch-switchBase.Mui-checked + .MuiSwitch-track': {backgroundColor: GOV.navySoft},
};

const selectSx = {
    backgroundColor: '#fff', fontSize: 13.5, borderRadius: 1.5, minWidth: 240,
    '& .MuiSelect-select': {py: 1},
    '& .MuiOutlinedInput-notchedOutline': {borderColor: GOV.cardBorder},
};

/* Yalnız hüququ olan istifadəçilər seçimdə görünür; məzuniyyətdə olanın qarşısında qeyd olunur. */
function UserSelect({users, value, onChange, disabled, emptyLabel, noUsersText}) {
    const list = users || [];
    if (list.length === 0) {
        return <Typography sx={{fontSize: 12, color: GOV.textMuted}}>{noUsersText}</Typography>;
    }
    return (
        <FormControl size="small">
            <Select
                displayEmpty value={value || ''} disabled={disabled} sx={selectSx}
                onChange={(e) => onChange(e.target.value === '' ? null : e.target.value)}
                renderValue={(v) => {
                    const u = list.find((x) => x.id === v);
                    if (!u) return <span style={{color: GOV.textMuted}}>{emptyLabel}</span>;
                    return u.on_leave ? `${u.full_name} — məzuniyyətdədir` : u.full_name;
                }}
            >
                <MenuItem value=""><em>{emptyLabel}</em></MenuItem>
                {list.map((u) => (
                    <MenuItem key={u.id} value={u.id}>
                        {u.full_name}{u.position ? ` · ${u.position}` : ''}
                        {u.on_leave && (
                            <Box component="span" sx={{ml: 1, fontSize: 11.5, fontWeight: 700, color: '#B26A00'}}>
                                məzuniyyətdədir
                            </Box>
                        )}
                    </MenuItem>
                ))}
            </Select>
        </FormControl>
    );
}

export default function Page() {
    const router = useRouter();
    const {enqueueSnackbar} = useSnackbar();
    const [rows, setRows] = useState(null);
    const [loading, setLoading] = useState(true);
    const [savingKey, setSavingKey] = useState(null);
    const [staged, setStaged] = useState({});

    const load = async () => {
        setLoading(true);
        try {
            const [cfg, settings] = await Promise.all([
                service_api.get(NEXT_API_ENDPOINTS.WORKFLOW.WORKFLOW_CONFIG),
                service_api.get(NEXT_API_ENDPOINTS.LICENSES.APPROVAL_SETTINGS),
            ]);
            setRows(cfg.data);
            const map = {};
            (settings.data || []).forEach((r) => {
                map[r.doc_type] = !!r.staged_approval_enabled;
            });
            setStaged(map);
        } catch (e) {
            enqueueSnackbar(handleError(e), {variant: 'error'});
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        load();
    }, []);

    const toggleStaged = async (docType, value) => {
        setSavingKey(docType);
        setStaged((p) => ({...p, [docType]: value}));
        try {
            await service_api.patch(NEXT_API_ENDPOINTS.LICENSES.APPROVAL_SETTINGS, {
                doc_type: docType, staged_approval_enabled: value,
            });
            enqueueSnackbar(value ? 'Mərhələli təsdiq aktivləşdirildi.' : 'Mərhələli təsdiq söndürüldü.',
                {variant: 'success', autoHideDuration: 2200});
        } catch (e) {
            enqueueSnackbar(handleError(e), {variant: 'error'});
            setStaged((p) => ({...p, [docType]: !value}));
        } finally {
            setSavingKey(null);
        }
    };

    const saveRow = async (row, patch) => {
        setSavingKey(row.doc_type);
        setRows((prev) => prev.map((r) => (r.doc_type === row.doc_type ? {...r, ...patch} : r)));
        try {
            await service_api.put(NEXT_API_ENDPOINTS.WORKFLOW.WORKFLOW_CONFIG, {
                doc_type: row.doc_type, ...patch,
            });
            enqueueSnackbar('Yadda saxlanıldı.', {variant: 'success', autoHideDuration: 1800});
        } catch (e) {
            enqueueSnackbar(handleError(e), {variant: 'error'});
            load();
        } finally {
            setSavingKey(null);
        }
    };

    return (
        <AppShell onReady={({user}) => {
            if (user && !user.is_staff && !user.is_superuser) router.replace('/inzibatci-paneli/tesdiq-axini');
        }}>
            <Box sx={{maxWidth: "90%", mx: 'auto', px: {xs: 2, md: 4}, py: {xs: 4, md: 6}}}>
                <Typography sx={{fontSize: 12.5, color: GOV.textMuted, mb: 1}}>
                    <Link component="button" onClick={() => router.push(APP_ROUTES.INZIBATCI)}
                          sx={{fontSize: 12.5, color: GOV.textMuted, textDecoration: 'none'}}>
                        İnzibatçı paneli
                    </Link>
                    {' / '}
                    <span style={{fontWeight: 700, color: GOV.textPrimary}}>Təsdiq axını</span>
                </Typography>

                <Typography sx={{fontSize: 11.5, fontWeight: 700, letterSpacing: 0.6, color: GOV.gold, mb: 0.5}}>
                    LİSENZİYA VƏ SƏNƏDLƏR · MƏRHƏLƏLİ TƏSDİQ
                </Typography>
                <Typography sx={{fontSize: 24, fontWeight: 800, color: GOV.textPrimary, mb: 2}}>
                    Təsdiq axını
                </Typography>

                <Box sx={{
                    display: 'flex', gap: 1.5, alignItems: 'flex-start',
                    backgroundColor: `${GOV.navy}08`, border: `1px solid ${GOV.navy}1A`,
                    borderRadius: 2, px: 2.5, py: 2, mb: 3, maxWidth: 960,
                }}>
                    <InfoOutlinedIcon sx={{fontSize: 20, color: GOV.navySoft, mt: 0.2}}/>
                    <Typography sx={{fontSize: 13, color: GOV.textMuted, lineHeight: 1.6}}>
                        Hər sənəd növü 3 mərhələdən keçir: <b>1. Yoxlama</b> (operator yoxlayır), <b>2. Təsdiq</b>
                        {' '}(həmin sənəd növü üzrə təsdiq hüququ olan istifadəçilərdən seçilir), <b>3. İmzalama</b>
                        {' '}(imza hüququ olan MSN rəhbərliyindən seçilir). Konkret şəxs seçilməsə, hüququ olan hər kəs edə bilər;
                        seçilmiş şəxs məzuniyyətdədirsə, hüququ olan digərləri edə bilər. Təsdiq hüququnu və imza hüququnu İstifadəçilər
                        formasından verə bilərsiniz. Mərhələli təsdiq söndürülərsə sənəd birbaşa aktiv olur.
                    </Typography>
                </Box>

                <Box sx={{backgroundColor: '#fff', border: `1px solid ${GOV.cardBorder}`, borderRadius: 2, overflow: 'hidden'}}>
                    {loading ? (
                        <Box sx={{display: 'flex', justifyContent: 'center', py: 6}}><CircularProgress size={26}/></Box>
                    ) : !rows || rows.length === 0 ? (
                        <Box sx={{textAlign: 'center', py: 6}}>
                            <Typography sx={{fontSize: 14, color: GOV.textMuted}}>Sənəd növü tapılmadı.</Typography>
                        </Box>
                    ) : (
                        <Box sx={{overflowX: 'auto'}}>
                            <Box component="table" sx={{width: '100%', borderCollapse: 'collapse', minWidth: 980}}>
                                <Box component="thead">
                                    <Box component="tr" sx={{borderBottom: `1px solid ${GOV.cardBorder}`, backgroundColor: GOV.pageBg}}>
                                        {['Sənəd növü', 'Mərhələli təsdiq', '1. Yoxlama', '2. Təsdiq', '3. İmzalama'].map((h) => (
                                            <Box component="th" key={h} sx={{
                                                textAlign: 'left', fontSize: 11, fontWeight: 700, color: GOV.textMuted,
                                                textTransform: 'uppercase', letterSpacing: 0.4, px: 2.5, py: 1.5,
                                            }}>{h}</Box>
                                        ))}
                                    </Box>
                                </Box>
                                <Box component="tbody">
                                    {rows.map((row) => {
                                        const on = staged[row.doc_type] ?? true;
                                        const saving = savingKey === row.doc_type;
                                        return (
                                            <Box component="tr" key={row.doc_type} sx={{
                                                borderBottom: `1px solid ${GOV.cardBorder}`, verticalAlign: 'top',
                                                opacity: saving ? 0.6 : 1, transition: 'opacity .15s',
                                            }}>
                                                <Box component="td" sx={{px: 2.5, py: 2}}>
                                                    <Typography sx={{fontSize: 13.5, fontWeight: 700, color: GOV.textPrimary}}>
                                                        {row.label}
                                                    </Typography>
                                                    {!on && (
                                                        <Typography sx={{fontSize: 11, color: GOV.textMuted, mt: 0.3}}>
                                                            Sənədlər birbaşa aktiv olur
                                                        </Typography>
                                                    )}
                                                </Box>
                                                <Box component="td" sx={{px: 2.5, py: 2}}>
                                                    <Switch size="small" checked={on} disabled={saving} sx={switchSx}
                                                            onChange={(e) => toggleStaged(row.doc_type, e.target.checked)}/>
                                                </Box>
                                                <Box component="td" sx={{px: 2.5, py: 2, opacity: on ? 1 : 0.4}}>
                                                    <Chip size="small" label="Operator yoxlayır"
                                                          sx={{fontSize: 11.5, fontWeight: 700, backgroundColor: `${GOV.gold}22`, color: GOV.goldDark}}/>
                                                </Box>
                                                <Box component="td" sx={{px: 2.5, py: 2, opacity: on ? 1 : 0.4}}>
                                                    <Box sx={{display: 'flex', alignItems: 'center', gap: 1, mb: 1}}>
                                                        <Switch size="small" checked={row.stage2_enabled !== false}
                                                                disabled={saving || !on} sx={switchSx}
                                                                onChange={(e) => saveRow(row, {stage2_enabled: e.target.checked})}/>
                                                        <Typography sx={{fontSize: 12, color: GOV.textMuted}}>
                                                            {row.stage2_enabled !== false ? 'Təsdiq mərhələsi aktivdir' : 'Təsdiq mərhələsi keçilir'}
                                                        </Typography>
                                                    </Box>
                                                    {row.stage2_enabled !== false && (
                                                        <UserSelect
                                                            users={row.approver_users} value={row.stage2_user} disabled={saving || !on}
                                                            onChange={(id) => saveRow(row, {stage2_user: id})}
                                                            emptyLabel="Təsdiq hüququ olan hər kəs"
                                                            noUsersText="Təsdiq hüququ olan istifadəçi yoxdur"/>
                                                    )}
                                                </Box>
                                                <Box component="td" sx={{px: 2.5, py: 2, opacity: on ? 1 : 0.4}}>
                                                    <UserSelect
                                                        users={row.signer_candidates} value={row.signer_user} disabled={saving || !on}
                                                        onChange={(id) => saveRow(row, {signer_user: id})}
                                                        emptyLabel="İmza hüququ olan hər kəs"
                                                        noUsersText="İmza hüququ olan istifadəçi yoxdur"/>
                                                </Box>
                                            </Box>
                                        );
                                    })}
                                </Box>
                            </Box>
                        </Box>
                    )}
                </Box>
            </Box>
        </AppShell>
    );
}
