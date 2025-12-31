import { useEffect } from "react";
import confetti from "canvas-confetti";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Coins, TrendingUp, Gift, Award } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

interface PointsCelebrationProps {
  points: number;
  description: string;
  show: boolean;
  onClose: () => void;
}

export function PointsCelebration({ points, description, show, onClose }: PointsCelebrationProps) {
  useEffect(() => {
    if (show && points > 0) {
      // Trigger confetti
      const duration = 3000;
      const animationEnd = Date.now() + duration;
      const defaults = { startVelocity: 30, spread: 360, ticks: 60, zIndex: 9999 };

      const randomInRange = (min: number, max: number) => {
        return Math.random() * (max - min) + min;
      };

      const interval = setInterval(() => {
        const timeLeft = animationEnd - Date.now();

        if (timeLeft <= 0) {
          clearInterval(interval);
          setTimeout(onClose, 500);
          return;
        }

        const particleCount = 50 * (timeLeft / duration);

        confetti({
          ...defaults,
          particleCount,
          origin: { x: randomInRange(0.1, 0.3), y: Math.random() - 0.2 }
        });
        confetti({
          ...defaults,
          particleCount,
          origin: { x: randomInRange(0.7, 0.9), y: Math.random() - 0.2 }
        });
      }, 250);

      return () => clearInterval(interval);
    }
  }, [show, points, onClose]);

  return (
    <AnimatePresence>
      {show && (
        <motion.div
          initial={{ opacity: 0, scale: 0.8, y: 50 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.8, y: -50 }}
          transition={{ type: "spring", duration: 0.5 }}
          className="fixed bottom-6 right-6 z-50 max-w-md"
          data-testid="notification-points-earned"
        >
          <Card className="border-primary/50 bg-gradient-to-br from-primary/10 to-chart-3/10 shadow-lg">
            <CardContent className="pt-6">
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-full bg-primary/20 flex items-center justify-center flex-shrink-0">
                  <Coins className="w-6 h-6 text-primary" />
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <Gift className="w-4 h-4 text-chart-3" />
                    <h3 className="font-bold text-foreground" data-testid="text-celebration-title">
                      Points Earned!
                    </h3>
                  </div>
                  <p className="text-sm text-muted-foreground mb-3" data-testid="text-celebration-description">
                    {description}
                  </p>
                  <div className="flex items-center gap-2">
                    <Badge variant="default" className="text-lg px-3 py-1" data-testid="badge-celebration-points">
                      <TrendingUp className="w-4 h-4 mr-1" />
                      +{points.toLocaleString()} points
                    </Badge>
                    <Badge variant="outline" className="text-sm" data-testid="badge-celebration-value">
                      <Award className="w-3 h-3 mr-1" />
                      ${(points / 1000).toFixed(2)}
                    </Badge>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
