import { createContext, useContext } from "react"

/** Website data: { content, locations, referral }. Provided by the public site and by the admin's visual editor. */
export const SiteCtx = createContext(null)
export const useSite = () => useContext(SiteCtx)
