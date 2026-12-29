<template>
  <div>
    <svg id="year-chart" :width="width" :height="height">
      <g id="year-data" fill="#69b3a2">
        <rect
          v-for="(d, i) in bundled"
          :key="i"
          :x="xScale(d.date)"
          :y="yScale(d.value)"
          :height="barHeight(d.value)"
          :width="xScale.bandwidth()"
        />
      </g>
      <g ref="brush" class="brush" />
      <g ref="xAxis" :transform="`translate(0,${height - margin.bottom})`" />
      <g ref="yAxis" :transform="`translate(${margin.left},0)`" />
    </svg>
    <p>{{ yearMin }} - {{ yearMax }}</p>
  </div>
</template>

<script>
import * as d3 from "d3";
import { mapState, mapMutations } from "vuex";

export default {
  data() {
    return {
      width: 800,
      height: 200,
      margin: { top: 20, right: 20, bottom: 30, left: 30 }
    };
  },
  computed: {
    ...mapState("records", ["records", "yearMin", "yearMax"]),
    bundled() {
      if (this.records.length > 0) {
        return d3
          .rollups(
            this.records,
            v => v.length,
            d => d3.timeYear(new Date(d.timestamp))
          )
          .map(([date, value]) => ({ date, value }));
      }

      return [];
    },
    xScale() {
      return d3
        .scaleBand()
        .domain(d3.timeYears(new Date(1920, 0, 1), new Date(2020, 11, 1)))
        .range([this.margin.left, this.width - this.margin.right])
        .padding(0.1);
    },
    yScale() {
      return d3
        .scaleLinear()
        .domain([0, d3.max(this.bundled, d => d.value)])
        .nice()
        .range([this.height - this.margin.bottom, this.margin.top]);
    },
    xAxisScale() {
      return d3
        .scaleTime()
        .domain([new Date(1920, 0, 1), new Date(2020, 11, 1)])
        .range([this.margin.left, this.width - this.margin.right]);
    },
    brushX() {
      return d3
        .brushX()
        .extent([
          [this.margin.left, this.margin.top],
          [this.width - this.margin.right, this.height - this.margin.bottom]
        ])
        .on("end", this.brushed);
    }
  },
  watch: {
    bundled() {
      if (this.bundled.length > 0) {
        const xAxis = d3.select(this.$refs.xAxis);
        xAxis.call(
          d3
            .axisBottom(this.xAxisScale)
            .ticks(d3.timeYear.every(5))
            .tickFormat(d3.timeFormat("%Y"))
        );

        const yAxis = d3.select(this.$refs.yAxis);
        yAxis.call(d3.axisLeft(this.yScale).ticks(5));
      }
    }
  },
  mounted() {
    const brush = d3.select(this.$refs.brush);
    brush.call(this.brushX);
  },
  methods: {
    ...mapMutations("records", [
      "disableYearFilter",
      "enableYearFilter",
      "setYearMin",
      "setYearMax"
    ]),
    barHeight(value) {
      return this.yScale(0) - this.yScale(value);
    },
    brushed(event) {
      if (!event.sourceEvent) return;

      const selection = event.selection;
      const interval = d3.timeYear.every(1);

      if (!selection) {
        this.disableYearFilter();
        return;
      }

      const [x0, x1] = selection.map(d =>
        interval.round(this.xAxisScale.invert(d))
      );
      const brush = d3.select(this.$refs.brush);
      brush
        .transition()
        .call(this.brushX.move, x1 > x0 ? [x0, x1].map(this.xAxisScale) : null);

      this.enableYearFilter();
      this.setYearMin(x0.getFullYear());
      this.setYearMax(x1.getFullYear());
    }
  }
};
</script>

<style lang="scss" scoped>
div {
  text-align: center;
}
</style>