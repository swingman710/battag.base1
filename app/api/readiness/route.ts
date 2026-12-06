import {storageConfigured} from '../../../lib/supabase-server';
import {actorFromHeaders,accessError} from '../../../lib/access';
export async function GET(req:Request){try{await actorFromHeaders(req.headers);return Response.json({identity:'Supabase Auth — approved company accounts',evidence:storageConfigured(),archive:!!(process.env.QAQC_ARCHIVE_URL&&process.env.QAQC_ARCHIVE_TOKEN)},{headers:{'Cache-Control':'no-store'}});}catch(e){return accessError(e);}}
