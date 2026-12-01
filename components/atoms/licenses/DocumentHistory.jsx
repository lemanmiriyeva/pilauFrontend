"use client"
import React, {useEffect, useState} from 'react';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import CircularProgress from '@mui/material/CircularProgress';
import {service_api} from "@/app/service";
import {NEXT_API_ENDPOINTS} from "@/app/urls";
import {GOV} from "@/components/theme/govColors";

const DOT = {ok: '#1E7A3C', bad: '#B42318', info: '#5B7DB1'};

const fmt = (v) => {
    const d = new Date(v);
    return isNaN(d.getTime()) ? '-' : d.toLocaleString('az-AZ');
};

/* Sənədin hərəkət tarixçəsi: kim, nə vaxt, nə etdi (zaman xətti). */
export default function DocumentHistory({docId, refreshKey}) {
    const [events, setEvents] = useState(null);

    useEffect(() => {
        if (!docId) return;
        let alive = true;
        service_api.get(NEXT_API_ENDPOINTS.LICENSES.PERMIT_HISTORY(docId))
            .then((res) => alive && setEvents(res.data?.results || []))
            .catch(() => alive && setEvents([]));
        return () => {
            alive = false;
        };
    }, [docId, refreshKey]);

    return (
        <Box sx={{
            mt: 3, p: 3, backgroundColor: '#fff', border: `1px solid ${GOV.cardBorder}`, borderRadius: 2,
        }}>
            <Typography sx={{fontSize: 15, fontWeight: 800, color: GOV.textPrimary, mb: 2}}>
                Hərəkət tarixçəsi
            </Typography>
            {events === null ? (
                <CircularProgress size={22}/>
            ) : events.length === 0 ? (
                <Typography sx={{fontSize: 13, color: GOV.textMuted}}>Qeyd yoxdur.</Typography>
            ) : (
                <Box sx={{position: 'relative', pl: 3}}>
                    <Box sx={{position: 'absolute', left: 7, top: 6, bottom: 6, width: 2, backgroundColor: GOV.cardBorder}}/>
                    {events.map((e, i) => (
                        <Box key={i} sx={{position: 'relative', pb: 2.25, '&:last-of-type': {pb: 0}}}>
                            <Box sx={{
                                position: 'absolute', left: -23, top: 4, width: 12, height: 12, borderRadius: '50%',
                                backgroundColor: DOT[e.kind] || DOT.info, border: '2px solid #fff', boxShadow: `0 0 0 1px ${GOV.cardBorder}`,
                            }}/>
                            <Typography sx={{fontSize: 13.5, fontWeight: 700, color: GOV.textPrimary}}>
                                {e.label}{e.user ? ` — ${e.user}` : ''}
                            </Typography>
                            <Typography sx={{fontSize: 12, color: GOV.textMuted}}>{fmt(e.at)}</Typography>
                            {e.comment && (
                                <Typography sx={{fontSize: 12.5, color: GOV.textPrimary, mt: 0.5}}>
                                    Qeyd: {e.comment}
                                </Typography>
                            )}
                        </Box>
                    ))}
                </Box>
            )}
        </Box>
    );
}
