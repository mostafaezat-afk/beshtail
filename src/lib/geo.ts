export type Coordinates = { lat: number; lng: number; accuracy?: number };

export function getCurrentPosition(): Promise<Coordinates> {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error("المتصفح لا يدعم تحديد الموقع. اكتب العنوان بدلًا منه."));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (position) => resolve({ lat: position.coords.latitude, lng: position.coords.longitude, accuracy: position.coords.accuracy }),
      () => reject(new Error("لم نتمكن من تحديد موقعك. اسمح بالوصول للموقع أو اكتب العنوان.")),
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 10000 },
    );
  });
}

export function formatCoordinates(point: Coordinates | null) {
  return point ? `${point.lat.toFixed(5)}، ${point.lng.toFixed(5)}` : "";
}
