'use server'
import {cookies} from "next/headers";
import {get_request} from "@/app/api/utils";
import {DJANGO_API_ENDPOINTS} from "@/app/urls";
import {handleError} from "@/app/utils";

export async function GET(req, {params}) {
    const access = cookies().get("access")
    const refresh = cookies().get("refresh")
    try {
        const search = new URL(req.url).search
        const res = await get_request(DJANGO_API_ENDPOINTS.LICENSES.PERMIT_HISTORY(params.id) + search, access, refresh)
        const text = await res.text()
        let data
        try {
            data = JSON.parse(text)
        } catch {
            data = {detail: `Backend ${res.status} qaytardı (JSON deyil).`}
        }
        return Response.json(data, {status: res.status})
    } catch (e) {
        return Response.json({detail: handleError(e)}, {status: 500})
    }
}
