import React from 'react'
import classNames from 'classnames'
import { Layout } from '../Layout.jsx'
import { sidebarLayoutStyles } from './SidebarLayout.styles'
import { LayoutContent } from '../LayoutContent.jsx'

export const SidebarLayout = ({
    className,
    style,
    children,
    side = 'left',
}) => (
    <Layout
        className={classNames(
            className,
            sidebarLayoutStyles.className,
            'sidebarLayoutContainer',
            `sidebarSide-${side}`
        )}
        style={{ display: 'flex', flexDirection: side === 'right' ? 'row-reverse' : 'row', ...style }}
    >
        {sidebarLayoutStyles.styles}
        {children[0] && React.cloneElement(children[0], { side })}
        <LayoutContent>{children[1]}</LayoutContent>
    </Layout>
)
