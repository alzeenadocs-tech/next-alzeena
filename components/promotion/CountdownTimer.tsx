import { useEffect, useState } from "react";

interface CountdownTimerProps {
  targetDate: string;
  title: string;
}

interface TimeLeft {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
}

export default function CountdownTimer({ targetDate, title }: CountdownTimerProps) {
  const [timeLeft, setTimeLeft] = useState<TimeLeft>({
    days: 0,
    hours: 0,
    minutes: 0,
    seconds: 0,
  });

  useEffect(() => {
    const calculateTimeLeft = () => {
      const difference = new Date(targetDate).getTime() - new Date().getTime();

      if (difference > 0) {
        setTimeLeft({
          days: Math.floor(difference / (1000 * 60 * 60 * 24)),
          hours: Math.floor((difference / (1000 * 60 * 60)) % 24),
          minutes: Math.floor((difference / 1000 / 60) % 60),
          seconds: Math.floor((difference / 1000) % 60),
        });
      }
    };

    calculateTimeLeft();
    const timer = setInterval(calculateTimeLeft, 1000);

    return () => clearInterval(timer);
  }, [targetDate]);

  return (
    <div className="bg-gradient-to-r from-red-600 to-red-700 text-white py-4 px-4">
      <div className="max-w-3xl mx-auto text-center">
        <h2 className="text-lg md:text-xl font-bold mb-3">{title}</h2>
        <div className="flex justify-center gap-2 md:gap-4">
          <div className="bg-white bg-opacity-20 backdrop-blur-sm rounded-lg p-2 min-w-[60px] md:min-w-[70px]">
            <div className="text-xl md:text-2xl font-bold">{timeLeft.days}</div>
            <div className="text-xs md:text-sm mt-0.5">দিন</div>
          </div>
          <div className="bg-white bg-opacity-20 backdrop-blur-sm rounded-lg p-2 min-w-[60px] md:min-w-[70px]">
            <div className="text-xl md:text-2xl font-bold">{timeLeft.hours}</div>
            <div className="text-xs md:text-sm mt-0.5">ঘন্টা</div>
          </div>
          <div className="bg-white bg-opacity-20 backdrop-blur-sm rounded-lg p-2 min-w-[60px] md:min-w-[70px]">
            <div className="text-xl md:text-2xl font-bold">{timeLeft.minutes}</div>
            <div className="text-xs md:text-sm mt-0.5">মিনিট</div>
          </div>
          <div className="bg-white bg-opacity-20 backdrop-blur-sm rounded-lg p-2 min-w-[60px] md:min-w-[70px]">
            <div className="text-xl md:text-2xl font-bold">{timeLeft.seconds}</div>
            <div className="text-xs md:text-sm mt-0.5">সেকেন্ড</div>
          </div>
        </div>
      </div>
    </div>
  );
}

