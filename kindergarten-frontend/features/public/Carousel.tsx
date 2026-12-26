"use client";
import "swiper/css";
import "swiper/css/pagination";
import { A11y, Pagination } from "swiper/modules";
import { Swiper, SwiperSlide } from "swiper/react";
import type { ReactNode } from "react";

export function Carousel({ slides }: { slides: { key: number; node: ReactNode }[] }) {
  return (
    <Swiper modules={[Pagination, A11y]} pagination={{ clickable: true }} spaceBetween={24} slidesPerView={1.1}
      breakpoints={{ 640: { slidesPerView: 2 }, 1024: { slidesPerView: 3 } }} className="!pb-12"
      a11y={{ paginationBulletMessage: "Mergi la pagina {{index}}" }}>
      {slides.map((s) => <SwiperSlide key={s.key} className="!h-auto py-2">{s.node}</SwiperSlide>)}
    </Swiper>
  );
}
