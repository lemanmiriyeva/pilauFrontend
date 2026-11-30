"use client"
import React, {useCallback, useEffect, useState} from 'react';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import Link from '@mui/material/Link';
import Button from '@mui/material/Button';
import TextField from '@mui/material/TextField';
import CircularProgress from '@mui/material/CircularProgress';
import Autocomplete from '@mui/material/Autocomplete';
import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import DialogActions from '@mui/material/DialogActions';
import {useRouter} from "next/navigation";
import {useSnackbar} from "notistack";
import {service_api} from "@/app/service";
import {NEXT_API_ENDPOINTS} from "@/app/urls";
import {handleError} from "@/app/utils";
import {APP_ROUTES} from "@/components/constants";
import {GOV} from "@/components/theme/govColors";
import AppShell from "@/components/atoms/AppShell";

const todayStr = () => {
    const d = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

const userLabel = (u) => {
    const name = u.full_name || `${u.first_name || ''} ${u.last_name || ''}`.trim() || u.username;
    return u.username && name !== u.username ? `${name} (${u.username})` : name;
};

function StatusChip({op}) {
    const meta = op.is_enabled
        ? {label: 'Aktiv', bg: '#E8F5EC', fg: '#1E7A3C'}
        : {label: 'Baş admin söndürüb', bg: '#FDECEC', fg: '#B42318'};
    return (
        <Box sx={{display: 'inline-flex', px: 1.25, py: 0.4, borderRadius: 5, fontSize: 12, fontWeight: 700, backgroundColor: meta.bg, color: meta.fg}}>
            {meta.label}
        </Box>
    );
}

const WORK_META = {
    icra_olunur: {label: 'İcra olunur', bg: '#FFF6E5', fg: '#9A6A00'},
    icra_olunub: {label: 'İcra olunub', bg: '#E8F5EC', fg: '#1E7A3C'},
    imtina: {label: 'İmtina olunub', bg: '#FDECEC', fg: '#B42318'},
};

function WorkChip({status, fallback}) {
    const meta = WORK_META[status] || {label: fallback || '—', bg: GOV.pageBg, fg: GOV.textMuted};
    return (
        <Box sx={{display: 'inline-flex', px: 1.1, py: 0.3, borderRadius: 5, fontSize: 11.5, fontWeight: 700, backgroundColor: meta.bg, color: meta.fg}}>
            {meta.label}
        </Box>
    );
}

function StatCard({label, value}) {
    return (
        <Box sx={{flex: '1 1 180px', backgroundColor: '#fff', border: `1px solid ${GOV.cardBorder}`, borderRadius: 2, p: 2}}>
            <Typography sx={{fontSize: 11.5, fontWeight: 700, color: GOV.textMuted, letterSpacing: 0.4}}>{label.toUpperCase()}</Typography>
            <Typography sx={{fontSize: 24, fontWeight: 800, color: GOV.textPrimary, mt: 0.5}}>{value}</Typography>
        </Box>
    );
}

export default function Page() {
    const router = useRouter();
    const {enqueueSnackbar} = useSnackbar();
    const [day, setDay] = useState(todayStr());
    const [data, setData] = useState(null);
    const [worksOp, setWorksOp] = useState(null);
    const [works, setWorks] = useState(null);
    const [worksFilter, setWorksFilter] = useState('');
    const [busyId, setBusyId] = useState(null);
    const [createOpen, setCreateOpen] = useState(false);
    const [msnUsers, setMsnUsers] = useState([]);
    const [usersLoading, setUsersLoading] = useState(false);
    const [selectedUser, setSelectedUser] = useState(null);
    const [creating, setCreating] = useState(false);
    const [created, setCreated] = useState(null);

    const load = useCallback(async (d) => {
        try {
            const res = await service_api.get(`${NEXT_API_ENDPOINTS.WORKFLOW.OPERATORS}?date=${d}`);
            setData(res.data);
        } catch (e) {
            enqueueSnackbar(e?.response?.data?.detail || handleError(e), {variant: 'error'});
            setData({results: [], settings: {}, totals: {}, can_edit: false});
        }
    }, []);

    useEffect(() => {
        load(day);
    }, [day]);

    // "Operator yarat" açılanda MSN istifadəçilərini bir dəfə yüklə
    useEffect(() => {
        if (!createOpen) return;
        let cancelled = false;
        (async () => {
            setUsersLoading(true);
            try {
                const res = await service_api.get(NEXT_API_ENDPOINTS.WORKFLOW.OPERATOR_CANDIDATES);
                if (!cancelled) setMsnUsers(Array.isArray(res.data) ? res.data : []);
            } catch (e) {
                enqueueSnackbar(e?.response?.data?.detail || handleError(e), {variant: 'error'});
            } finally {
                if (!cancelled) setUsersLoading(false);
            }
        })();
        return () => { cancelled = true; };
    }, [createOpen]);

    const canEdit = !!data?.can_edit;
    const rows = data?.results || [];
    const operatorUsernames = new Set(rows.map((r) => r.username));
    const availableUsers = msnUsers.filter((u) => !operatorUsernames.has(u.username));

    const openWorks = async (op, status = '') => {
        setWorksOp(op);
        setWorksFilter(status);
        setWorks(null);
        try {
            const q = status ? `?status=${status}` : '';
            const res = await service_api.get(`${NEXT_API_ENDPOINTS.WORKFLOW.OPERATOR_WORKS(op.id)}${q}`);
            setWorks(res.data?.results || []);
        } catch (e) {
            enqueueSnackbar(e?.response?.data?.detail || handleError(e), {variant: 'error'});
            setWorks([]);
        }
    };

    const toggle = async (op, enabled) => {
        setBusyId(op.id);
        try {
            await service_api.patch(NEXT_API_ENDPOINTS.WORKFLOW.OPERATOR(op.id), {is_enabled: enabled});
            await load(day);
        } catch (e) {
            enqueueSnackbar(e?.response?.data?.detail || handleError(e), {variant: 'error'});
        } finally {
            setBusyId(null);
        }
    };

    const remove = async (op) => {
        if (!window.confirm(`${op.full_name} operatorluqdan çıxarılsın? (İstifadəçi hesabı qalır.)`)) return;
        setBusyId(op.id);
        try {
            await service_api.delete(NEXT_API_ENDPOINTS.WORKFLOW.OPERATOR(op.id));
            await load(day);
        } catch (e) {
            enqueueSnackbar(e?.response?.data?.detail || handleError(e), {variant: 'error'});
        } finally {
            setBusyId(null);
        }
    };

    const closeCreate = () => {
        setCreateOpen(false);
        setSelectedUser(null);
    };

    const createOperator = async () => {
        if (!selectedUser) return;
        setCreating(true);
        try {
            const res = await service_api.post(NEXT_API_ENDPOINTS.WORKFLOW.OPERATORS, {user_id: selectedUser.id});
            setCreated(res.data);
            closeCreate();
            await load(day);
        } catch (e) {
            const d = e?.response?.data;
            const firstFieldError = d && typeof d === 'object' ? Object.values(d).flat().find((v) => typeof v === 'string') : null;
            enqueueSnackbar(d?.detail || firstFieldError || handleError(e), {variant: 'error'});
        } finally {
            setCreating(false);
        }
    };

    return (
        <AppShell>
            <Box sx={{maxWidth: "90%", mx: 'auto', px: {xs: 2, md: 4}, py: {xs: 4, md: 6}}}>
                <Typography sx={{fontSize: 12.5, color: GOV.textMuted, mb: 1}}>
                    <Link component="button" onClick={() => router.push(APP_ROUTES.HOME)}
                          sx={{fontSize: 12.5, color: GOV.textMuted, textDecoration: 'none'}}>Ana səhifə</Link>
                    {' / '}
                    <Link component="button" onClick={() => router.push(APP_ROUTES.INZIBATCI)}
                          sx={{fontSize: 12.5, color: GOV.textMuted, textDecoration: 'none'}}>İnzibatçı paneli</Link>
                    {' / '}
                    <span style={{fontWeight: 700, color: GOV.textPrimary}}>Operatorlar</span>
                </Typography>

                <Box sx={{display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 2, mb: 3}}>
                    <Box>
                        <Typography sx={{fontSize: 24, fontWeight: 800, color: GOV.textPrimary}}>Operatorlar</Typography>
                        <Typography sx={{fontSize: 13, color: GOV.textMuted, mt: 0.5}}>
                            Lisenziya və icazə sənədlərini yoxlayan MSN operatorları və gündəlik iş statistikası.
                        </Typography>
                    </Box>
                    <Box sx={{display: 'flex', gap: 1.5, alignItems: 'center', flexWrap: 'wrap'}}>
                        <TextField type="date" size="small" label="Tarix" value={day}
                                   onChange={(e) => setDay(e.target.value || todayStr())}
                                   InputLabelProps={{shrink: true}}/>
                        {canEdit && (
                            <>
                            <Button variant="outlined" onClick={() => router.push('/lisenziya-icazeleri/operator-jurnal')}
                                    sx={{textTransform: 'none', fontWeight: 700}}>Fəaliyyət jurnalı</Button>
                            <Button variant="contained" onClick={() => setCreateOpen(true)}
                                    sx={{backgroundColor: GOV.navy, textTransform: 'none', fontWeight: 700, '&:hover': {backgroundColor: GOV.navyMid}}}>
                                + Operator yarat
                            </Button></>
                        )}
                    </Box>
                </Box>

                {data && !canEdit && (
                    <Box sx={{p: 2, mb: 3, borderRadius: 2, backgroundColor: '#E7EEFA', border: '1px solid #A9C0EA'}}>
                        <Typography sx={{fontSize: 13, color: '#1F4E9A', fontWeight: 700}}>
                            Bu səhifəni yalnız görə bilərsiniz. Redaktə (operator yaratmaq, aç/söndür) yalnız Baş admin üçündür.
                        </Typography>
                    </Box>
                )}

                {!data ? (
                    <Box sx={{display: 'flex', justifyContent: 'center', py: 8}}><CircularProgress size={26}/></Box>
                ) : (
                    <>
                        <Box sx={{display: 'flex', gap: 2, flexWrap: 'wrap', mb: 3}}>
                            <StatCard label="Operator sayı" value={data.totals?.operators ?? 0}/>
                            <StatCard label="Seçilmiş gün yaradılan" value={data.totals?.created_today ?? 0}/>
                            <StatCard label="Seçilmiş gün yoxlanılan" value={data.totals?.reviewed_today ?? 0}/>
                            <StatCard label="Yoxlama gözləyən" value={data.totals?.pending_documents ?? 0}/>
                        </Box>

                        <Box sx={{backgroundColor: '#fff', border: `1px solid ${GOV.cardBorder}`, borderRadius: 2, overflowX: 'auto'}}>
                            <Box sx={{minWidth: 920}}>
                                <Box sx={{
                                    display: 'grid', gridTemplateColumns: '1.6fr 0.8fr 0.9fr 0.9fr 0.9fr 1.6fr', gap: 1.5, px: 2.5, py: 1.5,
                                    backgroundColor: GOV.pageBg, borderBottom: `1px solid ${GOV.cardBorder}`,
                                    fontSize: 11, fontWeight: 700, color: GOV.textMuted, letterSpacing: 0.4,
                                }}>
                                    <span>OPERATOR</span><span>BU GÜN YARADIB</span><span>İCRA OLUNUR</span>
                                    <span>İCRA OLUNUB</span><span>İMTİNA OLUNUB</span><span>STATUS / ƏMƏLİYYAT</span>
                                </Box>
                                {rows.length === 0 ? (
                                    <Typography sx={{fontSize: 13.5, color: GOV.textMuted, textAlign: 'center', py: 5}}>
                                        Hələ operator yoxdur.
                                    </Typography>
                                ) : rows.map((op) => {
                                    return (
                                        <Box key={op.id} sx={{
                                            display: 'grid', gridTemplateColumns: '1.6fr 0.8fr 0.9fr 0.9fr 0.9fr 1.6fr', gap: 1.5, px: 2.5, py: 1.75,
                                            alignItems: 'center', borderBottom: `1px solid ${GOV.cardBorder}`, '&:last-of-type': {borderBottom: 'none'},
                                            backgroundColor: op.is_enabled ? '#fff' : '#FAFAFB', opacity: busyId === op.id ? 0.55 : 1,
                                        }}>
                                            <Box sx={{minWidth: 0}}>
                                                <Typography sx={{fontSize: 13.5, fontWeight: 700, color: GOV.textPrimary}}>{op.full_name}</Typography>
                                                <Typography sx={{fontSize: 11.5, color: GOV.textMuted, overflow: 'hidden', textOverflow: 'ellipsis'}}>
                                                    {op.username} · {op.email}
                                                </Typography>
                                            </Box>
                                            <Typography sx={{fontSize: 14, fontWeight: 700}}>{op.created_today}</Typography>
                                            <Button size="small" onClick={() => openWorks(op, 'icra_olunur')}
                                                    sx={{justifyContent: 'flex-start', fontSize: 14, fontWeight: 800, color: '#9A6A00', minWidth: 0}}>
                                                {op.works_running}
                                            </Button>
                                            <Button size="small" onClick={() => openWorks(op, 'icra_olunub')}
                                                    sx={{justifyContent: 'flex-start', fontSize: 14, fontWeight: 800, color: '#1E7A3C', minWidth: 0}}>
                                                {op.works_done}
                                            </Button>
                                            <Button size="small" onClick={() => openWorks(op, 'imtina')}
                                                    sx={{justifyContent: 'flex-start', fontSize: 14, fontWeight: 800, color: '#B42318', minWidth: 0}}>
                                                {op.works_rejected}
                                            </Button>
                                            <Box sx={{display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap'}}>
                                                <StatusChip op={op}/>
                                                <Button size="small" onClick={() => openWorks(op, '')}
                                                        sx={{textTransform: 'none', fontWeight: 700, fontSize: 12}}>İşlər</Button>
                                                {canEdit && (op.is_enabled ? (
                                                    <Button size="small" disabled={busyId === op.id} onClick={() => toggle(op, false)}
                                                            sx={{textTransform: 'none', fontWeight: 700, fontSize: 12}}>
                                                        Söndür
                                                    </Button>
                                                ) : (
                                                    <Button size="small" variant="contained" disabled={busyId === op.id} onClick={() => toggle(op, true)}
                                                            sx={{backgroundColor: GOV.navy, textTransform: 'none', fontWeight: 700, fontSize: 12, '&:hover': {backgroundColor: GOV.navyMid}}}>
                                                        Aç
                                                    </Button>
                                                ))}
                                                {canEdit && (
                                                    <Button size="small" color="error" disabled={busyId === op.id} onClick={() => remove(op)}
                                                            sx={{textTransform: 'none', fontSize: 12}}>Sil</Button>
                                                )}
                                            </Box>
                                        </Box>
                                    );
                                })}
                            </Box>
                        </Box>
                    </>
                )}
            </Box>

            {/* Operatorun işləri və statusu */}
            <Dialog open={!!worksOp} onClose={() => setWorksOp(null)} fullWidth maxWidth="md">
                <DialogTitle sx={{fontSize: 16, fontWeight: 700}}>
                    {worksOp?.full_name} — işlər
                </DialogTitle>
                <DialogContent>
                    <Box sx={{display: 'flex', gap: 1, mb: 2, flexWrap: 'wrap'}}>
                        {[['', 'Hamısı'], ['icra_olunur', 'İcra olunur'], ['icra_olunub', 'İcra olunub'], ['imtina', 'İmtina olunub']].map(([k, l]) => (
                            <Button key={k || 'all'} size="small" variant={worksFilter === k ? 'contained' : 'outlined'}
                                    onClick={() => openWorks(worksOp, k)}
                                    sx={{textTransform: 'none', fontWeight: 700, fontSize: 12.5}}>{l}</Button>
                        ))}
                    </Box>
                    {works === null ? (
                        <Box sx={{display: 'flex', justifyContent: 'center', py: 4}}><CircularProgress size={24}/></Box>
                    ) : works.length === 0 ? (
                        <Typography sx={{fontSize: 13.5, color: GOV.textMuted, textAlign: 'center', py: 4}}>İş tapılmadı.</Typography>
                    ) : works.map((w) => (
                        <Box key={w.id} sx={{
                            display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 2,
                            py: 1.25, borderBottom: `1px solid ${GOV.cardBorder}`,
                        }}>
                            <Box sx={{minWidth: 0}}>
                                <Typography sx={{fontSize: 13.5, fontWeight: 700, color: GOV.textPrimary}}>
                                    {w.number} · {w.doc_type_display}
                                </Typography>
                                <Typography sx={{fontSize: 12, color: GOV.textMuted}}>
                                    {w.organization || '—'}{w.comment ? ` · ${w.comment}` : ''}
                                </Typography>
                            </Box>
                            <WorkChip status={w.work_status} fallback={w.work_status_label}/>
                        </Box>
                    ))}
                </DialogContent>
                <DialogActions sx={{px: 3, pb: 2.5}}>
                    <Button onClick={() => setWorksOp(null)} sx={{textTransform: 'none'}}>Bağla</Button>
                </DialogActions>
            </Dialog>

            {/* Operator yarat: mövcud MSN istifadəçilərindən seçim */}
            <Dialog open={createOpen} onClose={closeCreate} fullWidth maxWidth="sm">
                <DialogTitle sx={{fontSize: 16, fontWeight: 700}}>Yeni operator</DialogTitle>
                <DialogContent>
                    <Typography sx={{fontSize: 12.5, color: GOV.textMuted, mb: 2}}>
                        Operator kimi təyin etmək üçün MSN-in mövcud istifadəçilərindən birini seçin.
                    </Typography>
                    <Autocomplete
                        options={availableUsers}
                        value={selectedUser}
                        loading={usersLoading}
                        onChange={(_, v) => setSelectedUser(v)}
                        getOptionLabel={userLabel}
                        isOptionEqualToValue={(o, v) => o.id === v.id}
                        noOptionsText="Təyin edilə biləcək MSN istifadəçisi tapılmadı"
                        loadingText="Yüklənir..."
                        renderInput={(params) => (
                            <TextField {...params} size="small" label="MSN istifadəçisi"
                                       InputProps={{
                                           ...params.InputProps,
                                           endAdornment: (
                                               <>
                                                   {usersLoading ? <CircularProgress size={16}/> : null}
                                                   {params.InputProps.endAdornment}
                                               </>
                                           ),
                                       }}/>
                        )}
                    />
                    {selectedUser && (
                        <Box sx={{mt: 2, p: 1.5, borderRadius: 1.5, backgroundColor: GOV.pageBg, fontSize: 12.5, color: GOV.textMuted}}>
                            {selectedUser.email || '—'}{selectedUser.phone ? ` · ${selectedUser.phone}` : ''}
                            {(selectedUser.department_name || selectedUser.position_name)
                                ? ` · ${[selectedUser.department_name, selectedUser.position_name].filter(Boolean).join(' / ')}` : ''}
                        </Box>
                    )}
                </DialogContent>
                <DialogActions sx={{px: 3, pb: 2.5}}>
                    <Button onClick={closeCreate} sx={{textTransform: 'none'}}>Ləğv et</Button>
                    <Button variant="contained" disabled={creating || !selectedUser} onClick={createOperator}
                            sx={{backgroundColor: GOV.navy, textTransform: 'none', fontWeight: 700, '&:hover': {backgroundColor: GOV.navyMid}}}>
                        {creating ? 'Təyin edilir...' : 'Operator təyin et'}
                    </Button>
                </DialogActions>
            </Dialog>

            {/* Yaradıldı - müvəqqəti şifrə */}
            <Dialog open={!!created} onClose={() => setCreated(null)} fullWidth maxWidth="xs">
                <DialogTitle sx={{fontSize: 16, fontWeight: 700}}>Operator təyin edildi</DialogTitle>
                <DialogContent>
                    <Typography sx={{fontSize: 13.5, mb: 1.5}}>
                        <b>{created?.full_name}</b> ({created?.username}) operator kimi təyin edildi.
                    </Typography>
                    <Typography sx={{fontSize: 12, color: GOV.textMuted}}>
                        İstifadəçi öz mövcud hesabı ilə daxil olacaq.
                    </Typography>
                </DialogContent>
                <DialogActions sx={{px: 3, pb: 2.5}}>
                    <Button variant="contained" onClick={() => setCreated(null)}
                            sx={{backgroundColor: GOV.navy, textTransform: 'none', fontWeight: 700}}>Bağla</Button>
                </DialogActions>
            </Dialog>
        </AppShell>
    );
}