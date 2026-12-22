import * as React from 'react';
import { useTheme } from '@mui/material/styles';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import { PieChart, Pie, Tooltip, Cell } from 'recharts';

export const renderGradeTooltip = (props, unit = "validators", title) => {
  const { active, payload } = props;
  if (active && payload && payload.length) {
    const data = payload[0] && payload[0].payload;
    return (
      <Box
        sx={{
          bgcolor: '#fff',
          p: 2,
          m: 0,
          borderRadius: 1,
          boxShadow: 'rgba(50, 50, 93, 0.25) 0px 2px 5px -1px, rgba(0, 0, 0, 0.3) 0px 1px 3px -1px',
          minWidth: '192px'
         }}
      >
        <Typography component="div" variant="caption" color="inherit" paragraph
          sx={{ display: 'flex', justifyContent: 'space-between', gap: 2 }}>
          <b>Grade {data.payload.name}</b>
          {title ? <span>{title}</span> : null}
        </Typography>
        <Typography component="div" variant="caption" color="inherit">
        <span style={{ marginRight: '8px', color: data.fill }}>●</span>{data.payload.quantity} {unit} ({Math.round(data.payload.value*100)/100}%)
        </Typography>
      </Box>
    );
  }

  return null;
};

export default function GradesPieChart({data, size, dark, showNetworkName, networkName, onClick, scale = 1, unit = "validators", children}) {
  const theme = useTheme();
  const k = (px) => px * scale;
  return (
    <Box
        sx={{
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'flex-end',
          alignItems: 'flex-end',
          width: k(size === "lg" ? 288 : (size === "md" ? 208 : 64)),
        }}
        >
          <Box
            onClick={onClick}
            onKeyDown={onClick ? (e) => e.key === 'Enter' && e.target === e.currentTarget && onClick() : undefined}
            role={onClick ? 'link' : undefined}
            tabIndex={onClick ? 0 : undefined}
            sx={{display: 'flex', justifyContent: 'center', alignItems: 'center', position: 'relative',
              ...(onClick ? { cursor: 'pointer', borderRadius: '50%' } : {})}}>
            {showNetworkName ?
              <Box sx={{
                position: 'absolute',
                display: 'flex', justifyContent: 'center', alignItems: 'center',
                width: k(254),
                height: k(254),
                borderRadius: "50%",
                background: `radial-gradient(circle closest-side, ${theme.palette.background.paper} 20%, ${theme.palette.grey[200]} 72%)`,
                boxShadow: 'rgba(255, 255, 255, 0.1) 0px 1px 1px 0px inset, rgba(50, 50, 93, 0.25) 0px 50px 100px -20px, rgba(0, 0, 0, 0.3) 0px 30px 60px -30px',
                }}>
                {/* TODO: Add logo or network name here */}
              </Box>
               : null}
            {/* the small charts have a full white circle behind, not transparent */}
            {!dark && (size === 'sm' || size === 'xs') ?
              <Box sx={{
                position: 'absolute',
                top: '50%',
                left: '50%',
                width: size === 'sm' ? 64 : 52,
                height: size === 'sm' ? 64 : 52,
                transform: 'translate(-50%, -50%)',
                borderRadius: '50%',
                bgcolor: theme.palette.background.paper,
                pointerEvents: 'none',
              }} /> : null}
            <PieChart
              style={onClick ? { cursor: 'pointer' } : undefined}
              width={k(size === "lg" ? 272 : (size === "md" ? 208 : 64))} height={k(size === "lg" ? 272 : (size === "md" ? 272 : (size === "sm" ? 64 : 52)))}>
            <Pie
                isAnimationActive={false}
                dataKey="value"
                data={data}
                cx="50%"
                cy="50%"
                outerRadius={k(size === "lg" ? 128 : (size === "md" ? 96 : (size === "sm" ? 32 : 26)))}
                innerRadius={k(size === "lg" ? 92 : (size === "md" ? 64 : (size === "sm" ? 20 : 18)))}
                startAngle={90}
                endAngle={-360}
                labelLine={false}
              >
                {data.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={theme.palette.grade[entry.name]} borderRadius
                  stroke={ size === 'xs' ? theme.palette.grey[50] : theme.palette.background.paper} strokeWidth={1} />
                ))}
              </Pie>
              {size === 'lg' ?
                <Pie
                  isAnimationActive={false}
                  dataKey="value"
                  data={[{ value: 1 }]}
                  cx="50%"
                  cy="50%"
                  outerRadius={k(128)}
                  innerRadius={k(126)}
                  fill={theme.palette.background.paper}
                  stroke="none"
                  style={{ pointerEvents: 'none' }}
                /> : null}
              {!showNetworkName ?
                (size === "md" ?
                  <text x="50%" y="50%" fill={dark ? theme.palette.text.secondary : theme.palette.grey[800]} style={{
                    fontFamily: theme.typography.h2.fontFamily,
                    fontSize: theme.typography.h2.fontSize,
                    color: dark ? theme.palette.text.secondary : 'default'
                    }} textAnchor={'middle'} dominantBaseline="central">
                    {data.slice().sort((a, b) => b.value - a.value)[0].name}
                  </text> :
                  <text x="50%" y="50%" fill={dark ? theme.palette.text.secondary : theme.palette.grey[800]} style={{
                    fontFamily: theme.typography.caption.fontFamily,
                    fontSize: theme.typography.caption.fontSize,
                    color: theme.typography.caption.color,
                    fontWeight: size === 'xs' ? 'normal' : 'bold'
                    }} textAnchor={'middle'} dominantBaseline="central">
                    {`${Math.floor(data.slice().sort((a, b) => b.value - a.value)[0].value)}%`}
                  </text>) : null
              }
              {!showNetworkName ?
                (size === "md" ?
                  <text x="50%" y="58%" fill={dark ? theme.palette.text.secondary : theme.palette.grey[800]} style={{
                    fontFamily: theme.typography.caption.fontFamily,
                    fontSize: theme.typography.caption.fontSize,
                    color: dark ? theme.palette.text.secondary : 'default'
                    }} textAnchor={'middle'} dominantBaseline="central">
                    majority
                  </text> :  null) : null
              }
              <Tooltip
                cursor={{fill: 'transparent'}}
                wrapperStyle={{ zIndex: 100 }}
                content={(props) => renderGradeTooltip(props, unit, networkName)} />
            </PieChart>
            {children}
        </Box>
    </Box>
  );
}
