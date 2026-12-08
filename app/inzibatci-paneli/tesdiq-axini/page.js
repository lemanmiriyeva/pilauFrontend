"use client"
import React, {useState} from 'react';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import Link from '@mui/material/Link';
import {useRouter} from "next/navigation";
import {APP_ROUTES} from "@/components/constants";
import {GOV} from "@/components/theme/govColors";
import AppShell from "@/components/atoms/AppShell";

/** Qurum admini üçün: öz təşkilatının təsdiq axını (Nazirlik admini ümumi səhifəni istifadə edir). */
export default function Page() {
    const router = useRouter();
    const [user, setUser] = useState(null);

    return (
        <AppShell onReady={({user}) => {
            if (user?.is_staff || user?.is_superuser) router.replace(APP_ROUTES.TESDIQ_AXINI);
            else setUser(user);
        }}>
            <Box sx={{maxWidth: "90%", mx: 'auto', px: {xs: 2, md: 4}, py: {xs: 4, md: 6}}}>
                <Typography sx={{fontSize: 12.5, color: GOV.textMuted, mb: 3}}>
                    <Link component="button" onClick={() => router.push(APP_ROUTES.INZIBATCI)}
                          sx={{fontSize: 12.5, color: GOV.textMuted, textDecoration: 'none'}}>
                        Giriş nəzarəti
                    </Link>
                    {' / '}<span>Təsdiq axını</span>
                </Typography>
                <Typography sx={{fontSize: 22, fontWeight: 800, color: GOV.textPrimary, mb: 3}}>Təsdiq axını</Typography>
                <Box sx={{
                    backgroundColor: '#fff', border: `1px solid ${GOV.cardBorder}`, borderRadius: 2, p: 3, maxWidth: 720,
                }}>
                    <Typography sx={{fontSize: 14, color: GOV.textPrimary, lineHeight: 1.7}}>
                        Qurum səviyyəsində təsdiq mərhələsi ləğv edilib. Sənədlər 3 mərhələdən keçir:
                        <b> Yoxlama</b> (operator), <b>Təsdiq</b> (təsdiq hüququ olan istifadəçilər) və
                        <b> İmzalama</b> (imza hüququ olan MSN rəhbərliyi). Bu mərhələləri Nazirlik admini tənzimləyir.
                    </Typography>
                </Box>
            </Box>
        </AppShell>
    );
}
