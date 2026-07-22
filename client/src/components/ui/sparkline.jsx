import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

function Sparkline({ data, color = '#235347', height = 100, width = '100%', dataKey = 'enrollments', nameKey = 'month' }) {
  if (!data || data.length === 0) return null;

  const maxValue = Math.max(...data.map(d => d[dataKey]), 1);

  // Custom tooltip to avoid duplicate values from gradient line
  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      const entry = payload[0];
      return (
        <div style={{ borderRadius: '6px', border: '1px solid #e2e8f0', fontSize: '11px', padding: '4px 8px', background: '#fff' }}>
          <p style={{ margin: 0, color: '#64748b' }}>{label}</p>
          <p style={{ margin: 0, color: entry.color, fontWeight: 500 }}>
            {entry.value} {nameKey === 'month' ? 'Enrollments' : 'Revenue'}
          </p>
        </div>
      );
    }
    return null;
  };

  return (
    <ResponsiveContainer width={width} height={height}>
      <LineChart data={data} margin={{ top: 5, right: 5, bottom: 5, left: 5 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#e2ebe5" vertical={false} />
        <XAxis 
          dataKey={nameKey} 
          stroke="#64748b" 
          fontSize={10} 
          tick={{ fill: '#64748b' }}
          axisLine={false}
          tickLine={false}
        />
        <YAxis 
          stroke="#64748b" 
          fontSize={10} 
          tick={{ fill: '#64748b' }}
          axisLine={false}
          tickLine={false}
          domain={[0, 'dataMax + 20%']}
        />
        <Tooltip content={<CustomTooltip />} />
        <Line
          type="monotone"
          dataKey={dataKey}
          stroke={color}
          strokeWidth={2}
          dot={{ fill: color, r: 3, strokeWidth: 2 }}
          activeDot={{ r: 5, stroke: color, strokeWidth: 2 }}
          isAnimationActive={false}
        />
        <Line
          type="monotone"
          dataKey={dataKey}
          stroke={color}
          strokeWidth={0}
          fillOpacity={0.1}
          fill={`url(#gradient-${color.replace('#', '')})`}
          hide // Hide from tooltip
        />
        <defs>
          <linearGradient id={`gradient-${color.replace('#', '')}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor={color} stopOpacity={0.3} />
            <stop offset="95%" stopColor={color} stopOpacity={0} />
          </linearGradient>
        </defs>
      </LineChart>
    </ResponsiveContainer>
  );
}

export default Sparkline;