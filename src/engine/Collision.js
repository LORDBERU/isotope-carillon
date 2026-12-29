// Collision detection utilities (AABB, Circle, Circle-AABB, Point)

export const Collision = {
  /**
   * Axis-Aligned Bounding Box overlap test.
   * Each rect has { x, y, width, height }.
   */
  aabb(a, b) {
    return (
      a.x < b.x + b.width &&
      a.x + a.width > b.x &&
      a.y < b.y + b.height &&
      a.y + a.height > b.y
    );
  },

  /**
   * Circle vs Circle overlap test.
   * Each circle has { x, y, radius }.
   */
  circle(a, b) {
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const r = a.radius + b.radius;
    return dx * dx + dy * dy <= r * r;
  },

  /**
   * Circle vs AABB overlap test.
   * circle: { x, y, radius }, rect: { x, y, width, height }
   */
  circleAABB(circle, rect) {
    const closestX = Math.max(rect.x, Math.min(circle.x, rect.x + rect.width));
    const closestY = Math.max(rect.y, Math.min(circle.y, rect.y + rect.height));
    const dx = circle.x - closestX;
    const dy = circle.y - closestY;
    return dx * dx + dy * dy <= circle.radius * circle.radius;
  },

  /**
   * Point inside AABB test.
   */
  pointInAABB(px, py, rect) {
    return (
      px >= rect.x &&
      px <= rect.x + rect.width &&
      py >= rect.y &&
      py <= rect.y + rect.height
    );
  },

  /**
   * Point inside Circle test.
   */
  pointInCircle(px, py, circle) {
    const dx = px - circle.x;
    const dy = py - circle.y;
    return dx * dx + dy * dy <= circle.radius * circle.radius;
  },

  /**
   * Clamp an entity's rect inside logical world bounds.
   */
  clampToBounds(rect, worldWidth, worldHeight) {
    rect.x = Math.max(0, Math.min(rect.x, worldWidth - rect.width));
    rect.y = Math.max(0, Math.min(rect.y, worldHeight - rect.height));
    return rect;
  },
};
