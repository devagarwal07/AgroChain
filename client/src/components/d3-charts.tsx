import { useEffect, useRef, useState, useCallback } from "react";
import * as d3 from "d3";

// Custom hook for responsive D3 charts
const useResizeObserver = (ref: React.RefObject<HTMLElement>) => {
  const [dimensions, setDimensions] = useState({ width: 0, height: 0 });

  const updateDimensions = useCallback(() => {
    if (ref.current) {
      const { width, height } = ref.current.getBoundingClientRect();
      setDimensions({ width, height: Math.max(height, 200) });
    }
  }, [ref]);

  useEffect(() => {
    updateDimensions();
    
    if (!ref.current) return;
    
    const resizeObserver = new ResizeObserver(updateDimensions);
    resizeObserver.observe(ref.current);
    
    return () => resizeObserver.disconnect();
  }, [updateDimensions]);

  return dimensions;
};

interface YieldTrendData {
  month: string;
  predicted: number;
  actual: number;
}

interface HealthHeatmapData {
  zone: string;
  health: number;
  x: number;
  y: number;
}

interface YieldTrendChartProps {
  data: YieldTrendData[];
  width?: number;
  height?: number;
}

interface HealthHeatmapProps {
  data: HealthHeatmapData[];
  width?: number;
  height?: number;
}

export function YieldTrendChart({ data, width = 600, height = 300 }: YieldTrendChartProps) {
  const svgRef = useRef<SVGSVGElement>(null);
  const tooltipRef = useRef<HTMLDivElement>(null);
  const [tooltip, setTooltip] = useState<{visible: boolean, x: number, y: number, content: string}>({
    visible: false, x: 0, y: 0, content: ""
  });

  useEffect(() => {
    if (!data.length || !svgRef.current) return;

    const svg = d3.select(svgRef.current);
    svg.selectAll("*").remove();

    const margin = { top: 20, right: 80, bottom: 40, left: 50 };
    const innerWidth = width - margin.left - margin.right;
    const innerHeight = height - margin.top - margin.bottom;

    const g = svg
      .append("g")
      .attr("transform", `translate(${margin.left},${margin.top})`);

    // Scales
    const xScale = d3
      .scaleBand()
      .domain(data.map(d => d.month))
      .range([0, innerWidth])
      .padding(0.2);

    const yScale = d3
      .scaleLinear()
      .domain([0, d3.max(data, d => Math.max(d.predicted, d.actual)) || 100])
      .range([innerHeight, 0]);

    // Color scheme
    const colors = {
      predicted: "hsl(142, 45%, 35%)", // primary color
      actual: "hsl(38, 35%, 35%)"     // secondary color
    };

    // Bars for predicted values
    g.selectAll(".bar-predicted")
      .data(data)
      .enter()
      .append("rect")
      .attr("class", "bar-predicted")
      .attr("x", d => xScale(d.month)!)
      .attr("y", d => yScale(d.predicted))
      .attr("width", xScale.bandwidth() / 2)
      .attr("height", d => innerHeight - yScale(d.predicted))
      .attr("fill", colors.predicted)
      .attr("opacity", 0.8)
      .style("cursor", "pointer")
      .on("mouseover", function(event, d) {
        d3.select(this).attr("opacity", 1);
        setTooltip({
          visible: true,
          x: event.pageX,
          y: event.pageY - 10,
          content: `${d.month}: ${d.predicted} tons (predicted)`
        });
      })
      .on("mouseout", function() {
        d3.select(this).attr("opacity", 0.8);
        setTooltip(prev => ({ ...prev, visible: false }));
      });

    // Bars for actual values
    g.selectAll(".bar-actual")
      .data(data)
      .enter()
      .append("rect")
      .attr("class", "bar-actual")
      .attr("x", d => (xScale(d.month)!) + xScale.bandwidth() / 2)
      .attr("y", d => yScale(d.actual))
      .attr("width", xScale.bandwidth() / 2)
      .attr("height", d => innerHeight - yScale(d.actual))
      .attr("fill", colors.actual)
      .attr("opacity", 0.8)
      .style("cursor", "pointer")
      .on("mouseover", function(event, d) {
        d3.select(this).attr("opacity", 1);
        setTooltip({
          visible: true,
          x: event.pageX,
          y: event.pageY - 10,
          content: `${d.month}: ${d.actual} tons (actual)`
        });
      })
      .on("mouseout", function() {
        d3.select(this).attr("opacity", 0.8);
        setTooltip(prev => ({ ...prev, visible: false }));
      });

    // X Axis
    g.append("g")
      .attr("transform", `translate(0,${innerHeight})`)
      .call(d3.axisBottom(xScale))
      .selectAll("text")
      .style("font-size", "12px")
      .style("fill", "hsl(120, 8%, 45%)");

    // Y Axis
    g.append("g")
      .call(d3.axisLeft(yScale))
      .selectAll("text")
      .style("font-size", "12px")
      .style("fill", "hsl(120, 8%, 45%)");

    // Y Axis Label
    g.append("text")
      .attr("transform", "rotate(-90)")
      .attr("y", 0 - margin.left)
      .attr("x", 0 - (innerHeight / 2))
      .attr("dy", "1em")
      .style("text-anchor", "middle")
      .style("font-size", "12px")
      .style("fill", "hsl(120, 8%, 45%)")
      .text("Yield (tons)");

    // Legend
    const legend = g.append("g")
      .attr("transform", `translate(${innerWidth - 80}, 20)`);

    legend.append("rect")
      .attr("x", 0)
      .attr("y", 0)
      .attr("width", 12)
      .attr("height", 12)
      .attr("fill", colors.predicted);

    legend.append("text")
      .attr("x", 18)
      .attr("y", 10)
      .style("font-size", "12px")
      .style("fill", "hsl(120, 8%, 15%)")
      .text("Predicted");

    legend.append("rect")
      .attr("x", 0)
      .attr("y", 20)
      .attr("width", 12)
      .attr("height", 12)
      .attr("fill", colors.actual);

    legend.append("text")
      .attr("x", 18)
      .attr("y", 30)
      .style("font-size", "12px")
      .style("fill", "hsl(120, 8%, 15%)")
      .text("Actual");

  }, [data, width, height]);

  return (
    <div className="w-full overflow-x-auto relative">
      <svg
        ref={svgRef}
        width={width}
        height={height}
        className="bg-background"
      />
      {tooltip.visible && (
        <div 
          className="absolute bg-black text-white text-xs px-2 py-1 rounded pointer-events-none z-10"
          style={{ left: tooltip.x - 50, top: tooltip.y - 30 }}
        >
          {tooltip.content}
        </div>
      )}
    </div>
  );
}

export function HealthHeatmap({ data, width = 400, height = 300 }: HealthHeatmapProps) {
  const svgRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    if (!data.length || !svgRef.current) return;

    const svg = d3.select(svgRef.current);
    svg.selectAll("*").remove();

    const margin = { top: 20, right: 20, bottom: 40, left: 60 };
    const innerWidth = width - margin.left - margin.right;
    const innerHeight = height - margin.top - margin.bottom;

    const g = svg
      .append("g")
      .attr("transform", `translate(${margin.left},${margin.top})`);

    // Scales
    const xScale = d3
      .scaleLinear()
      .domain(d3.extent(data, d => d.x) as [number, number])
      .range([0, innerWidth]);

    const yScale = d3
      .scaleLinear()
      .domain(d3.extent(data, d => d.y) as [number, number])
      .range([innerHeight, 0]);

    const colorScale = d3
      .scaleSequential(d3.interpolateRdYlGn)
      .domain([50, 100]); // Health score range

    const radiusScale = d3
      .scaleSqrt()
      .domain(d3.extent(data, d => d.health) as [number, number])
      .range([8, 25]);

    // Create circles for each zone
    g.selectAll(".health-circle")
      .data(data)
      .enter()
      .append("circle")
      .attr("class", "health-circle")
      .attr("cx", d => xScale(d.x))
      .attr("cy", d => yScale(d.y))
      .attr("r", d => radiusScale(d.health))
      .attr("fill", d => colorScale(d.health))
      .attr("stroke", "hsl(120, 15%, 90%)")
      .attr("stroke-width", 2)
      .attr("opacity", 0.8);

    // Add zone labels
    g.selectAll(".zone-label")
      .data(data)
      .enter()
      .append("text")
      .attr("class", "zone-label")
      .attr("x", d => xScale(d.x))
      .attr("y", d => yScale(d.y) - radiusScale(d.health) - 5)
      .attr("text-anchor", "middle")
      .style("font-size", "10px")
      .style("font-weight", "500")
      .style("fill", "hsl(120, 8%, 15%)")
      .text(d => d.zone);

    // Add health score labels
    g.selectAll(".health-label")
      .data(data)
      .enter()
      .append("text")
      .attr("class", "health-label")
      .attr("x", d => xScale(d.x))
      .attr("y", d => yScale(d.y) + 4)
      .attr("text-anchor", "middle")
      .style("font-size", "12px")
      .style("font-weight", "600")
      .style("fill", "white")
      .text(d => `${d.health}%`);

    // X Axis
    g.append("g")
      .attr("transform", `translate(0,${innerHeight})`)
      .call(d3.axisBottom(xScale).tickFormat(() => ""))
      .selectAll("line, path")
      .style("stroke", "hsl(120, 15%, 90%)");

    // Y Axis
    g.append("g")
      .call(d3.axisLeft(yScale).tickFormat(() => ""))
      .selectAll("line, path")
      .style("stroke", "hsl(120, 15%, 90%)");

    // Title
    g.append("text")
      .attr("x", innerWidth / 2)
      .attr("y", -5)
      .attr("text-anchor", "middle")
      .style("font-size", "14px")
      .style("font-weight", "600")
      .style("fill", "hsl(120, 8%, 15%)")
      .text("Field Health Zones");

  }, [data, width, height]);

  return (
    <div className="w-full flex justify-center">
      <svg
        ref={svgRef}
        width={width}
        height={height}
        className="bg-background"
      />
    </div>
  );
}

export function NDVITimeSeries({ data, width = 500, height = 200 }: { data: Array<{date: string, ndvi: number}>, width?: number, height?: number }) {
  const svgRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    if (!data.length || !svgRef.current) return;

    const svg = d3.select(svgRef.current);
    svg.selectAll("*").remove();

    const margin = { top: 20, right: 30, bottom: 40, left: 50 };
    const innerWidth = width - margin.left - margin.right;
    const innerHeight = height - margin.top - margin.bottom;

    const g = svg
      .append("g")
      .attr("transform", `translate(${margin.left},${margin.top})`);

    // Parse dates
    const parseTime = d3.timeParse("%Y-%m-%d");
    const processedData = data.map(d => ({
      date: parseTime(d.date)!,
      ndvi: d.ndvi
    }));

    // Scales
    const xScale = d3
      .scaleTime()
      .domain(d3.extent(processedData, d => d.date) as [Date, Date])
      .range([0, innerWidth]);

    const yScale = d3
      .scaleLinear()
      .domain(d3.extent(processedData, d => d.ndvi) as [number, number])
      .range([innerHeight, 0]);

    // Line generator
    const line = d3
      .line<{date: Date, ndvi: number}>()
      .x(d => xScale(d.date))
      .y(d => yScale(d.ndvi))
      .curve(d3.curveMonotoneX);

    // Add the line
    g.append("path")
      .datum(processedData)
      .attr("fill", "none")
      .attr("stroke", "hsl(142, 45%, 35%)")
      .attr("stroke-width", 2)
      .attr("d", line);

    // Add dots
    g.selectAll(".dot")
      .data(processedData)
      .enter()
      .append("circle")
      .attr("class", "dot")
      .attr("cx", d => xScale(d.date))
      .attr("cy", d => yScale(d.ndvi))
      .attr("r", 3)
      .attr("fill", "hsl(142, 45%, 35%)");

    // X Axis
    const timeFormatter = d3.timeFormat("%m/%d");
    g.append("g")
      .attr("transform", `translate(0,${innerHeight})`)
      .call(d3.axisBottom(xScale).tickFormat((domainValue) => timeFormatter(domainValue as Date)))
      .selectAll("text")
      .style("font-size", "10px")
      .style("fill", "hsl(120, 8%, 45%)");

    // Y Axis
    g.append("g")
      .call(d3.axisLeft(yScale))
      .selectAll("text")
      .style("font-size", "10px")
      .style("fill", "hsl(120, 8%, 45%)");

    // Y Axis Label
    g.append("text")
      .attr("transform", "rotate(-90)")
      .attr("y", 0 - margin.left)
      .attr("x", 0 - (innerHeight / 2))
      .attr("dy", "1em")
      .style("text-anchor", "middle")
      .style("font-size", "10px")
      .style("fill", "hsl(120, 8%, 45%)")
      .text("NDVI");

  }, [data, width, height]);

  return (
    <div className="w-full">
      <svg
        ref={svgRef}
        width={width}
        height={height}
        className="bg-background"
      />
    </div>
  );
}