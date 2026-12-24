/** 사건의 브랜드 화면 주소. 사건 id의 끝 여덟 글자가 브랜드 id의 앞부분이다. */
export const caseBrandKey = (c: { id: string; brandSlug: string }) => (/^[a-z0-9-]+$/.test(c.brandSlug) ? c.brandSlug : c.id.slice(-8));
