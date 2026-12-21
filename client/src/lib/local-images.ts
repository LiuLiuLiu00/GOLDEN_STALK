const BASE_URL: string = import.meta.env.BASE_URL.endsWith('/')
  ? import.meta.env.BASE_URL
  : `${import.meta.env.BASE_URL}/`;

const LEGACY_IMAGE_KEY_TO_FILE: Record<string, string> = {
  aadleupmoz4li_ve_miaoda: 'crane-at-dawn.jpg',
  aadleumk6dueg_ve_miaoda: 'tiger-in-tall-grass.jpg',
  aadleuuimakeo_ve_miaoda: 'peony-in-full-bloom.jpg',
  aadleum5ojafg_ve_miaoda: 'heron-and-moon.jpg',
  aadleukpzjogi_ve_miaoda: 'koi-and-lotus.jpg',
  aadleump5r6gi_ve_miaoda: 'mountain-mist-no-3.jpg',
  aadleuqimikdq_ve_miaoda: 'bamboo-and-sparrow.jpg',
  aadleulhzxabg_ve_miaoda: 'crimson-dragon.jpg',
  aadleuqvqskjq_ve_miaoda: 'persimmon-branch.jpg',
  aadleunk4nwgo_ve_miaoda: 'harvest-moon.jpg',
  aadleutdylqjq_ve_miaoda: 'home-hero.jpg',
  aadleuunwqieo_ve_miaoda: 'home-craft-hands.jpg',
  aadleuxxwjaaq_ve_miaoda: 'home-straw-macro.jpg',
  aadlex6nylmgi_ve_miaoda: 'room-gallery.jpg',
  aadleyljbmidg_ve_miaoda: 'room-art-studio.jpg',
  aadleyeifykdg_ve_miaoda: 'room-corporate-lobby.jpg',
  aadleurpu5mco_ve_miaoda: 'room-living-room.jpg',
  aadleyr7dcsfi_ve_miaoda: 'heritage-history-han-origins.jpg',
  aadleyr3ockfy_ve_miaoda: 'heritage-history-tang-song-court.jpg',
  aadleyuov3qeq_ve_miaoda: 'heritage-history-ming-qing-workshop.jpg',
  aadleyqymyobo_ve_miaoda: 'heritage-history-2008-heritage.jpg',
  aadleyt6ktejo_ve_miaoda: 'heritage-history-today-kaifeng.jpg',
  aadleynp4nodq_ve_miaoda: 'heritage-process-01-harvest.jpg',
  aadleysngguha_ve_miaoda: 'heritage-process-02-select-clean.jpg',
  aadleysrd2gaq_ve_miaoda: 'heritage-process-03-steam-split.jpg',
  aadleywrxnojo_ve_miaoda: 'heritage-process-04-natural-dye.jpg',
  aadleymmjfslq_ve_miaoda: 'heritage-process-05-flatten-burnish.jpg',
  aadleytp27gly_ve_miaoda: 'heritage-process-06-sketch.jpg',
  aadleyvofbedq_ve_miaoda: 'heritage-process-08-press-frame.jpg',
};

export const localImage = (fileName: string): string => `${BASE_URL}images/${fileName}`;

export const resolveImageUrl = (imageUrl: string): string => {
  if (!imageUrl) return imageUrl;
  if (imageUrl.startsWith('data:') || imageUrl.startsWith('blob:')) return imageUrl;
  if (imageUrl.startsWith('http://') || imageUrl.startsWith('https://')) return imageUrl;
  if (imageUrl.includes('/storage/object/')) {
    const legacyKey: string | undefined = imageUrl.split('static%2F')[1]?.split(/[?&#]/)[0];
    const fileName: string | undefined = legacyKey
      ? LEGACY_IMAGE_KEY_TO_FILE[legacyKey]
      : undefined;
    if (fileName) return localImage(fileName);
  }
  if (imageUrl.startsWith('/images/')) return `${BASE_URL}${imageUrl.slice(1)}`;
  if (imageUrl.startsWith('images/')) return `${BASE_URL}${imageUrl}`;
  return imageUrl;
};
