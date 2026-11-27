import React from 'react'
import classNames from 'classnames'
import { layoutOverlayStyles } from './Layout.styles'

export const LayoutOverlay = React.forwardRef(
    ({ className, children, style, ...props }, ref) => (
        <div
            ref={ref}
            className={classNames(
                className,
                layoutOverlayStyles.className,
                'layoutOverlayContainer'
            )}
            style={{ position: 'relative', ...style }}
            {...props}
        >
            {layoutOverlayStyles.styles}
            {children}
        </div>
    )
)
