export function isChristmasSeason(now: Date = new Date()): boolean {
    const month = now.getMonth(); // 0 = Jan
    const day = now.getDate();
    return month === 11 || (month === 0 && day <= 2);
}
