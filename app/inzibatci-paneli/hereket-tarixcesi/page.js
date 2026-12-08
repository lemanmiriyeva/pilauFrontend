"use client"
import React, {useCallback, useEffect, useState} from 'react';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import Link from '@mui/material/Link';
import Button from '@mui/material/Button';
import TextField from '@mui/material/TextField';
import MenuItem from '@mui/material/MenuItem';
import Tabs from '@mui/material/Tabs';
import Tab from '@mui/material/Tab';
import CircularProgress from '@mui/material/CircularProgress';
import {useRouter} from "next/navigation";
import {useSnackbar} from "notistack";
import {service_api} from "@/app/service";
import {NEXT_API_ENDPOINTS} from "@/app/urls";
import {handleError} from "@/app/utils";
import {APP_ROUTES} from "@/components/constants";
import {GOV} from "@/components/theme/govColors";
import AppShell from "@/components/atoms/AppShell";

const PAGE_SIZE = 100;
const EMPTY = {user: '', object_type: '', date_from: '', date_to: '', q: '', only_changes: ''};

const fmtDateTime = (v) => {
    const d = new Date(v);
    return isNaN(d.getTime()) ? '-' : d.toLocaleString('az-AZ');
};

function ResultChip({code}) {
    const meta = code < 400
        ? {label: 'Uğurlu', bg: '#E8F5EC', fg: '#1E7A3C'}
        : (code === 401 || code === 403)
            ? {label: 'İcazə yoxdur', bg: '#FDECEC', fg: '#B42318'}
            : {label: `Xəta ${code}`, bg: '#FFF6E5', fg: '#9A6A00'};
    return (
        <Box sx={{display: 'inline-flex', px: 1.1, py: 0.3, borderRadius: 5, fontSize: 11.5, fontWeight: 700, backgroundColor: meta.bg, color: meta.fg}}>
            {meta.label}
        </Box>
    );
}

const SEC_LABELS = {
    LOGIN_SUCCESS: 'Sistemə daxil oldu', LOGIN_PASSWORD_OK: 'Parol düzgün (TOTP gözlənilir)',
    LOGIN_FAILED_UNKNOWN_USER: 'Uğursuz giriş cəhdi', LOGIN_BLOCKED_LOCKED: 'Bloklu hesabla giriş cəhdi',
    LOGOUT: 'Çıxış etdi', TOTP_VERIFY_FAILED: 'Yanlış TOTP kodu', TOTP_SETUP_COMPLETE: 'TOTP quraşdırıldı',
    TOTP_SETUP_FAILED: 'TOTP quraşdırma xətası', PASSWORD_CHANGED: 'Parolu dəyişdi',
    FIRST_LOGIN_PASSWORD_SET: 'İlk giriş parolunu təyin etdi', PASSWORD_RESET_REQUESTED: 'Parol sıfırlama tələbi',
    PASSWORD_RESET_SUCCESS: 'Parol sıfırlandı', PASSWORD_RESET_CODE_INVALID: 'Yanlış sıfırlama kodu',
    ADMIN_UNLOCK_USER: 'Admin istifadəçinin blokunu açdı', ADMIN_RESET_TOTP: 'Admin TOTP-ni sıfırladı',
    USER_CREATED: 'Yeni istifadəçi yaradıldı', PROFILE_SELF_UPDATE: 'Profilini dəyişdi',
    TOTP_ADMIN_HELP_REQUESTED: 'TOTP üçün admin yardımı istədi', TOTP_ADMIN_HELP_RESET_SUCCESS: 'TOTP admin yardımı ilə sıfırlandı',
};

function SecurityLog() {
    const {enqueueSnackbar} = useSnackbar();
    const [rows, setRows] = useState(null);
    const [total, setTotal] = useState(0);
    const [action, setAction] = useState('');
    const [actions, setActions] = useState([]);

    const load = useCallback(async (offset = 0) => {
        try {
            const params = new URLSearchParams({limit: '100', offset: String(offset)});
            if (action) params.set('action', action);
            const res = await service_api.get(`${NEXT_API_ENDPOINTS.AUDIT.SECURITY}?${params}`);
            setRows((prev) => (offset ? [...(prev || []), ...res.data.results] : res.data.results));
            setTotal(res.data.total || 0);
            setActions(res.data.actions || []);
        } catch (e) {
            enqueueSnackbar(e?.response?.data?.detail || handleError(e), {variant: 'error'});
            setRows((prev) => prev || []);
        }
    }, [action]);

    useEffect(() => {
        setRows(null);
        load(0);
    }, [load]);

    const GRID = '1.2fr 1.6fr 2fr 1.2fr 2fr';
    return (
        <>
            <Box sx={{p: 2, mb: 2.5, borderRadius: 2, backgroundColor: '#fff', border: `1px solid ${GOV.cardBorder}`, maxWidth: 360}}>
                <TextField select fullWidth size="small" label="Hadisə" value={action} onChange={(e) => setAction(e.target.value)}>
                    <MenuItem value="">Hamısı</MenuItem>
                    {actions.map((a) => <MenuItem key={a} value={a}>{SEC_LABELS[a] || a}</MenuItem>)}
                </TextField>
            </Box>
            <Box sx={{backgroundColor: '#fff', border: `1px solid ${GOV.cardBorder}`, borderRadius: 2, overflowX: 'auto'}}>
                <Box sx={{minWidth: 820}}>
                    <Box sx={{
                        display: 'grid', gridTemplateColumns: GRID, gap: 1.5, px: 2.5, py: 1.5, backgroundColor: GOV.pageBg,
                        borderBottom: `1px solid ${GOV.cardBorder}`, fontSize: 11, fontWeight: 700, color: GOV.textMuted, letterSpacing: 0.4,
                    }}>
                        <span>VAXT</span><span>İSTİFADƏÇİ</span><span>HADİSƏ</span><span>IP</span><span>DETAL</span>
                    </Box>
                    {rows === null ? (
                        <Box sx={{display: 'flex', justifyContent: 'center', py: 6}}><CircularProgress size={26}/></Box>
                    ) : rows.length === 0 ? (
                        <Typography sx={{fontSize: 13.5, color: GOV.textMuted, textAlign: 'center', py: 5}}>Qeyd tapılmadı.</Typography>
                    ) : rows.map((a) => (
                        <Box key={a.id} sx={{display: 'grid', gridTemplateColumns: GRID, gap: 1.5, px: 2.5, py: 1.4,
                            borderBottom: `1px solid ${GOV.cardBorder}`, alignItems: 'center'}}>
                            <Typography sx={{fontSize: 12.5, color: GOV.textMuted}}>{fmtDateTime(a.created_at)}</Typography>
                            <Typography sx={{fontSize: 13, fontWeight: 700}}>{a.user_name || '—'}</Typography>
                            <Typography sx={{fontSize: 13}}>{SEC_LABELS[a.action] || a.action}</Typography>
                            <Typography sx={{fontSize: 12.5, color: GOV.textMuted}}>{a.ip_address || '—'}</Typography>
                            <Typography sx={{fontSize: 12, color: GOV.textMuted, wordBreak: 'break-word'}}>{a.detail || ''}</Typography>
                        </Box>
                    ))}
                </Box>
            </Box>
            {rows && rows.length < total && (
                <Box sx={{mt: 1.5, textAlign: 'right'}}>
                    <Button size="small" onClick={() => load(rows.length)} sx={{textTransform: 'none', fontWeight: 700}}>Daha çox göstər</Button>
                </Box>
            )}
        </>
    );
}

export default function Page() {
    const router = useRouter();
    const {enqueueSnackbar} = useSnackbar();
    const [filters, setFilters] = useState(EMPTY);
    const [debouncedQ, setDebouncedQ] = useState('');
    const [meta, setMeta] = useState({users: [], object_types: []});
    const [tab, setTab] = useState('actions');
    const [rows, setRows] = useState(null);
    const [total, setTotal] = useState(0);
    const [loadingMore, setLoadingMore] = useState(false);
    const [openId, setOpenId] = useState(null);
    const [ready, setReady] = useState(false);

    useEffect(() => {
        const u = new URLSearchParams(window.location.search).get('user');
        if (u) setFilters((p) => ({...p, user: u}));
        setReady(true);
    }, []);

    useEffect(() => {
        const t = setTimeout(() => setDebouncedQ(filters.q), 350);
        return () => clearTimeout(t);
    }, [filters.q]);

    const buildParams = useCallback((offset) => {
        const params = new URLSearchParams({limit: String(PAGE_SIZE), offset: String(offset)});
        ['user', 'object_type', 'date_from', 'date_to', 'only_changes'].forEach((k) => filters[k] && params.set(k, filters[k]));
        if (debouncedQ.trim()) params.set('q', debouncedQ.trim());
        return params.toString();
    }, [filters.user, filters.object_type, filters.date_from, filters.date_to, filters.only_changes, debouncedQ]);

    const load = useCallback(async () => {
        try {
            const res = await service_api.get(`${NEXT_API_ENDPOINTS.AUDIT.HISTORY}?${buildParams(0)}`);
            setRows(res.data.results || []);
            setTotal(res.data.total || 0);
            setMeta({users: res.data.users || [], object_types: res.data.object_types || []});
        } catch (e) {
            enqueueSnackbar(e?.response?.data?.detail || handleError(e), {variant: 'error'});
            setRows((prev) => prev || []);
        }
    }, [buildParams]);

    useEffect(() => {
        if (ready) load();
    }, [load, ready]);

    const loadMore = async () => {
        setLoadingMore(true);
        try {
            const res = await service_api.get(`${NEXT_API_ENDPOINTS.AUDIT.HISTORY}?${buildParams(rows.length)}`);
            setRows((prev) => [...prev, ...(res.data.results || [])]);
        } catch (e) {
            enqueueSnackbar(e?.response?.data?.detail || handleError(e), {variant: 'error'});
        } finally {
            setLoadingMore(false);
        }
    };

    const setF = (k) => (e) => setFilters((p) => ({...p, [k]: e.target.value}));
    const hasFilters = Object.values(filters).some((v) => String(v).trim() !== '');
    const GRID = '1.1fr 1.2fr 2fr 2fr 1.4fr 0.9fr';

    return (
        <AppShell>
            <Box sx={{maxWidth: "90%", mx: 'auto', px: {xs: 2, md: 4}, py: {xs: 4, md: 6}}}>
                <Typography sx={{fontSize: 12.5, color: GOV.textMuted, mb: 1}}>
                    <Link component="button" onClick={() => router.push(APP_ROUTES.INZIBATCI)}
                          sx={{fontSize: 12.5, color: GOV.textMuted, textDecoration: 'none'}}>İnzibatçı paneli</Link>
                    {' / '}
                    <span style={{fontWeight: 700, color: GOV.textPrimary}}>Hərəkət tarixçəsi</span>
                </Typography>
                <Typography sx={{fontSize: 24, fontWeight: 800, color: GOV.textPrimary}}>Hərəkət tarixçəsi</Typography>
                <Typography sx={{fontSize: 13, color: GOV.textMuted, mt: 0.5, mb: 3}}>
                    İstifadəçilərin sənəd, təşkilat, nomenklatura, istifadəçi və təsdiq axını üzrə etdiyi əməliyyatlar: kim, nə vaxt, nəyi, hansı IP-dən. Qeydlər silinmir və dəyişdirilmir.
                </Typography>

                <Tabs value={tab} onChange={(_, v) => setTab(v)} sx={{mb: 2}}>
                    <Tab value="actions" label="Əməliyyatlar" sx={{textTransform: 'none', fontWeight: 700}}/>
                    <Tab value="security" label="Giriş / çıxış və təhlükəsizlik" sx={{textTransform: 'none', fontWeight: 700}}/>
                </Tabs>

                {tab === 'security' ? <SecurityLog/> : (
                <>
                <Box sx={{
                    display: 'grid', gap: 1.5, p: 2, mb: 2.5, borderRadius: 2, backgroundColor: '#fff', border: `1px solid ${GOV.cardBorder}`,
                    gridTemplateColumns: {xs: '1fr', md: '1.4fr 1.2fr 1fr 1fr 1.6fr 1fr auto'}, alignItems: 'center',
                }}>
                    <TextField select size="small" label="İstifadəçi" value={filters.user} onChange={setF('user')}>
                        <MenuItem value="">Hamısı</MenuItem>
                        {meta.users.map((o) => (
                            <MenuItem key={o.id} value={String(o.id)}>{o.name}</MenuItem>
                        ))}
                    </TextField>
                    <TextField select size="small" label="Obyekt" value={filters.object_type} onChange={setF('object_type')}>
                        <MenuItem value="">Hamısı</MenuItem>
                        {meta.object_types.map((t) => <MenuItem key={t.key} value={t.key}>{t.label}</MenuItem>)}
                    </TextField>
                    <TextField size="small" type="date" label="Tarixdən" value={filters.date_from} onChange={setF('date_from')} InputLabelProps={{shrink: true}}/>
                    <TextField size="small" type="date" label="Tarixə qədər" value={filters.date_to} onChange={setF('date_to')} InputLabelProps={{shrink: true}}/>
                    <TextField size="small" label="Əməliyyat və ya obyekt üzrə axtar" value={filters.q} onChange={setF('q')}/>
                    <TextField select size="small" label="Növ" value={filters.only_changes} onChange={setF('only_changes')}>
                        <MenuItem value="">Dəyişikliklər və baxışlar</MenuItem>
                        <MenuItem value="1">Yalnız dəyişikliklər</MenuItem>
                    </TextField>
                    <Button disabled={!hasFilters} onClick={() => setFilters(EMPTY)} sx={{textTransform: 'none', fontWeight: 700}}>Təmizlə</Button>
                </Box>

                <Box sx={{backgroundColor: '#fff', border: `1px solid ${GOV.cardBorder}`, borderRadius: 2, overflowX: 'auto'}}>
                    <Box sx={{minWidth: 980}}>
                        <Box sx={{
                            display: 'grid', gridTemplateColumns: GRID, gap: 1.5, px: 2.5, py: 1.5, backgroundColor: GOV.pageBg,
                            borderBottom: `1px solid ${GOV.cardBorder}`, fontSize: 11, fontWeight: 700, color: GOV.textMuted, letterSpacing: 0.4,
                        }}>
                            <span>VAXT</span><span>İSTİFADƏÇİ</span><span>ƏMƏLİYYAT</span><span>OBYEKT</span><span>TƏŞKİLAT</span><span>NƏTİCƏ</span>
                        </Box>
                        {rows === null ? (
                            <Box sx={{display: 'flex', justifyContent: 'center', py: 6}}><CircularProgress size={26}/></Box>
                        ) : rows.length === 0 ? (
                            <Typography sx={{fontSize: 13.5, color: GOV.textMuted, textAlign: 'center', py: 5}}>Qeyd tapılmadı.</Typography>
                        ) : rows.map((a) => {
                            const open = openId === a.id;
                            return (
                                <Box key={a.id} sx={{borderBottom: `1px solid ${GOV.cardBorder}`, '&:last-of-type': {borderBottom: 'none'}}}>
                                    <Box onClick={() => setOpenId(open ? null : a.id)}
                                         sx={{display: 'grid', gridTemplateColumns: GRID, gap: 1.5, px: 2.5, py: 1.6, alignItems: 'center',
                                             cursor: 'pointer', '&:hover': {backgroundColor: GOV.pageBg}}}>
                                        <Typography sx={{fontSize: 12.5, color: GOV.textMuted}}>{fmtDateTime(a.created_at)}</Typography>
                                        <Typography sx={{fontSize: 13, fontWeight: 700}}>{a.user_name || a.username}</Typography>
                                        <Typography sx={{fontSize: 13}}>{a.action_label}</Typography>
                                        <Typography sx={{fontSize: 12.5, color: GOV.textPrimary}}>{a.object_label || '—'}</Typography>
                                        <Typography sx={{fontSize: 12.5, color: GOV.textMuted}}>{a.organization_name || '—'}</Typography>
                                        <ResultChip code={a.status_code}/>
                                    </Box>
                                    {open && (
                                        <Box sx={{px: 2.5, pb: 2, backgroundColor: GOV.pageBg}}>
                                            <Typography sx={{fontSize: 12, color: GOV.textMuted, mb: 0.75}}>
                                                {a.method} {a.path} · IP: {a.ip_address || '—'} · istifadəçi: {a.username}
                                            </Typography>
                                            <Box component="pre" sx={{
                                                m: 0, p: 1.5, borderRadius: 1.5, backgroundColor: '#fff', border: `1px solid ${GOV.cardBorder}`,
                                                fontSize: 12, overflowX: 'auto', whiteSpace: 'pre-wrap',
                                            }}>
                                                {Object.keys(a.detail || {}).length ? JSON.stringify(a.detail, null, 2) : 'Əlavə detal yoxdur.'}
                                            </Box>
                                        </Box>
                                    )}
                                </Box>
                            );
                        })}
                    </Box>
                </Box>

                {rows && (
                    <Box sx={{display: 'flex', alignItems: 'center', justifyContent: 'space-between', mt: 1.5}}>
                        <Typography sx={{fontSize: 11.5, color: GOV.textMuted}}>Göstərilir: {rows.length} / {total}</Typography>
                        {rows.length < total && (
                            <Button size="small" disabled={loadingMore} onClick={loadMore} sx={{textTransform: 'none', fontWeight: 700}}>
                                {loadingMore ? 'Yüklənir...' : 'Daha çox göstər'}
                            </Button>
                        )}
                    </Box>
                )}
                </>
                )}
            </Box>
        </AppShell>
    );
}